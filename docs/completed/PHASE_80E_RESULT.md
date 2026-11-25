# Phase 80E — RESULT: the Verification Report PDF and the full-results HTML for an assessor; Thai tone marks in the PDF

Date 2026-11-12 (session started 16:49; all times +07:00). Prompt: `docs/PHASE_80E_PROMPT_REPORT_FOR_ASSESSOR.md`. Specification:
owner rulings R57–R68 (`docs/PHASE_80D_STATUS.md` :109–169) and R72 (:73).
Nothing committed, pushed or deployed. All work in `C:\Users\seela\Desktop\LIMS-New`. The worktree
`C:\Users\seela\Desktop\LIMS-New\.claude\worktrees\phase-75-email-code-login-5aad3b` was not touched.

**Outcome.** The Task 1 gate passed; no STOP condition was met. Tasks 2–4 are built. Task 5: the only existing test
lines that changed are 80A / 80B lines that lock the old report wording or structure, plus the SHA-256 value at
`phase80dPlatformValidationField.test.tsx:392` (§6). No other existing test failed. Full suite: 296 files, 5278 tests,
0 failed. `npx tsc --noEmit -p .`: exit 0. The owner's checks on the app and by eye are still open (§9).

## 1. Pre-work output (start of the session, 16:49)

- `git branch`: `* feature/trace-ui` (HEAD `4cf4cb4`). The other branches: `+ claude/phase-75-email-code-login-5aad3b`
  (checked out in the known worktree), `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`,
  `feature/data-recorder`, `master`, `recovery-before-20251128-113145`, `recovery/20251128-115142`.
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New  4cf4cb4 [feature/trace-ui]`
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]`
    (known; not touched)
- `git status --short`: 121 entries (the uncommitted phase work).
- node processes (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):
  - 25164: `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - 35688: `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  - 672, 5264, 22172 and 30384: `@modelcontextprotocol/server-pdf` from
    `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\` (a Claude tool, not the app).
- `netstat -ano` on :5173: PID 35688 (vite).
- The folder the dev server served: a GET of `/src/services/validationReport/reportLabels.ts` from :5173 returned
  HTTP 200, 23,685 bytes. The file exists only in `C:\Users\seela\Desktop\LIMS-New`. It is not in
  `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`, `C:\Users\seela\Desktop\LIMS-New\Backup-API-Gdrive-Key` or the
  phase-75 worktree. So the dev server served the main folder. No process command line contains `LIMS-New-Backup`.
- The session paused for the usage reset and resumed the same day. At the resume the branch was still
  `feature/trace-ui` `4cf4cb4`, with the same two worktrees and 121 status entries. The ten files to change were
  byte-identical to the copies taken before any edit. The dev server was no longer running: no vite process and
  nothing on :5173. It was not restarted, because every check in this phase is a test.
- Every 80A–80E file is untracked, so `git diff` shows nothing for them. The diffs in §3 and §6 are taken against
  copies made before any edit:
  `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\cab8b948-096c-44b8-a396-36435df99330\scratchpad\before\`.

## 2. Test counts and tsc

| When | Files | Tests | Failed | tsc |
|---|---:|---:|---:|---|
| Before any change (full run 16:50, 366 s) | 295 | 5257 | 1 | exit 0 |
| Task 1 gate, `phase80eReportForAssessor.test.ts` (19:25, before any section was rebuilt) | 1 | 17 | 0 | not run at the gate itself; exit 0 at 19:12 and at 19:34 |
| Final (full run 20:02, 405 s) | 296 | 5278 | 0 | exit 0 (20:10) |

- The one failure before any change was `src/pages/__tests__/phase77WorkEntryPage.test.tsx` "summary → Save calls
  createInstrumentLog once and lands on the instrument page with the message". Run alone at 17:00, all 10 of its tests
  passed. It is the known Phase 77 flake (the 80D RESULT reported 0 failed). It was not touched.
- After the gate the old tests were run (19:30). Only two lines failed, both in `phase80aReportContentHtml.test.ts`:
  :96, the 69-key count (the prompt names it at :54), and :143, where the worst now also has a name and a point (the
  prompt does not name this line; see §8). The old PDF and HTML tests still passed, so no section had been rebuilt at
  the gate.
- Every tsc run in this session exited 0: 17:00 (before any change), 19:12, 19:34, 19:40, 19:43 and 20:10 (final).
- Final = before + 1 file + 21 tests: the new 80E file, with 17 gate tests and 4 Task 3/4 tests. No existing test was
  added or removed.
- Full run output: `…\scratchpad\full-run1.txt`. tsc output: `…\scratchpad\final-tsc.txt` (empty).

## 3. Files

| File | Lines before → now | What |
|---|---|---|
| `src/services/validationReport/reportContent.ts` | 407 → 799 | Task 2: names, points, groups, exact flag, relative difference, section 5 groups, conclusion, criteria, issue, Platform field; `itemText`; × 10ⁿ numbers |
| `src/services/validationReport/reportLabels.ts` | 119 → 154 | 13 new labels; `bilingualOnce`, `fillPlaceholders` |
| `src/services/validationReport/pdfLabels.ts` | 25 → 66 | 17 new labels; header comment brought up to date |
| `src/services/validationReport/verificationReportPdf.ts` | 678 → 1145 | Task 3: the ten sections; tone marks and × 10ⁿ drawn in paragraphs and table cells |
| `src/services/validationReport/fullResultsHtml.ts` | 445 → 498 | Task 4: names, points, groups, the new columns, `<sup>` |
| `src/services/validationReport/pdfThai.ts` (new) | 145 | Task 1a: raised tone marks for one pdf only |
| `src/services/__tests__/phase80eReportForAssessor.test.ts` (new) | 859 | the gate (17 tests) and 4 Task 3/4 tests |
| `src/services/__tests__/phase80aReportContentHtml.test.ts` | 446 → 449 | R67 lines only (§6) |
| `src/services/__tests__/phase80bVerificationReportPdf.test.ts` | 520 → 541 | R67 lines only (§6) |
| `src/services/__tests__/phase80bReportDownloads.test.tsx` | 370 → 370 | R67 lines only (§6) |
| `src/services/__tests__/phase80dPlatformValidationField.test.tsx` | 706 → 706 | the SHA-256 value at :392 only |
| `docs/PHASE_80E_RESULT.md` (new) | — | this file |

`phase80bVerificationReportPdfReal.test.ts` (193 lines) did not need any change.

**Files newer than the prompt.** The prompt was saved 2026-11-12 16:45:45. Searched with
`find src public functions scripts docs -newer docs/PHASE_80E_PROMPT_REPORT_FOR_ASSESSOR.md -type f -not -path '*/node_modules/*'`
at 20:03, and again after this file was written (skipping node_modules with `-prune`). Both times the result is
exactly the 11 code and test files above, plus this file in the second search, plus one more:

- `docs/PHASE_80D_STATUS.md`, saved 16:45:57. That is 12 s after the prompt and 3.5 minutes before this session's
  first message (16:49:36). This session never wrote to it; the session log has no write to that path. It is
  untracked. I take it to be the planner's save together with the prompt. The owner should confirm.
- Nothing in `public`, `functions` or `scripts`.

**Not changed.** All three files are tracked, show no `git status` entry, and have an empty `git diff HEAD`:

- `src/services/thaiPdfFontService.ts`: SHA-256 `4D80291036DD3AE383458009E8E4294C6565E4EE7E8E85598C6C95B3019969A9`.
- `public/fonts/Sarabun-Regular.ttf`: `226D4F368FBC0457990DDEF2692679BADFD2C1A4E89E5AC4D43C10BA7743B2F1`, the prompt's value.
- `public/fonts/Sarabun-Bold.ttf`: `D38308CA27D067B9A1B79006337C1F9A66C29AA016D96A9D88D3801DA7FA83B9`, the prompt's value.

Also not changed: `src/pages/TemplateValidationPage.tsx`, every other service, and the rules and index files. All
scratch files were kept in the scratchpad (none in `src/`).

## 4. Task 1 gate output

From the final full run (the same lines as at the gate). 1a: glyph ids, heights and advances in both fonts, the width
of "ที่", and the glyph ids drawn for "ที่ ทั้ง กี่ ปี้ | ก่อน". 1b: the text operations of a paragraph and of a table
cell. 1c: the content facts. Then the whole-PDF check and the Task 3/4 checks.

```
[phase80e] 1a normal: U+E48 plain 735 'uni0E48' y 689..903 adv 0; raised 736 'uni0E48.small' y 1007..1200 adv 0; upper vowels reach y 952
[phase80e] 1a normal: U+E49 plain 738 'uni0E49' y 689..957 adv 0; raised 739 'uni0E49.small' y 1007..1250 adv 0; upper vowels reach y 952
[phase80e] 1a normal: U+E4A plain 741 'uni0E4A' y 689..944 adv 0; raised 742 'uni0E4A.small' y 1007..1234 adv 0; upper vowels reach y 952
[phase80e] 1a normal: U+E4B plain 744 'uni0E4B' y 689..917 adv 0; raised 745 'uni0E4B.small' y 1007..1224 adv 0; upper vowels reach y 952
[phase80e] 1a normal: U+E4C plain 746 'uni0E4C' y 689..973 adv 0; raised 747 'uni0E4C.small' y 1007..1265 adv 0; upper vowels reach y 952
[phase80e] 1a bold: U+E48 plain 735 'uni0E48' y 684..903 adv 0; raised 736 'uni0E48.small' y 1017..1215 adv 0; upper vowels reach y 966
[phase80e] 1a bold: U+E49 plain 738 'uni0E49' y 684..971 adv 0; raised 739 'uni0E49.small' y 1017..1277 adv 0; upper vowels reach y 966
[phase80e] 1a bold: U+E4A plain 741 'uni0E4A' y 684..955 adv 0; raised 742 'uni0E4A.small' y 1017..1254 adv 0; upper vowels reach y 966
[phase80e] 1a bold: U+E4B plain 744 'uni0E4B' y 684..923 adv 0; raised 745 'uni0E4B.small' y 1017..1242 adv 0; upper vowels reach y 966
[phase80e] 1a bold: U+E4C plain 746 'uni0E4C' y 684..983 adv 0; raised 747 'uni0E4C.small' y 1017..1281 adv 0; upper vowels reach y 966
[phase80e] 1a width of "ที่" at 9 pt: 2.0859749999999995 mm before, 2.0859749999999995 mm mapped
[phase80e] 1a drawn glyph ids: 460 754 736 3 460 733 739 438 3 432 754 736 3 464 754 739 | 432 735 485 462 | 460 754 736 3 460 733 739 438 | 432 735 485 462
[phase80e] 1b paragraph ops: "ผลต่างสัมพัทธ์ / Relative difference: 8.93 × 10" 9 pt at y 776.0845866141732; "−11" 6.3 pt at y 779.2345866141732; " end" 9 pt at y 776.0845866141732
[phase80e] 1b cell ops: "Item" 8 pt at x 43.08661417322835 y 774.9955118110236; "Value" 8 pt at x 128.12598425196853 y 774.9955118110236; "M_U" 8 pt at x 43.08661417322835 y 757.7923622047244; "8.93 × 10" 8 pt at x 128.12598425196853 y 757.7923622047244; "−11" 5.6 pt at x 160.88598425196852 y 760.5923622047244; "line one|line two|line three" 8 pt at x 43.08661417322835 y 740.5892125984252; "Numbers: pass when not" 8 pt at x 128.12598425196853 y 740.5892125984252; "more than 1 × 10" 8 pt at x 128.12598425196853 y 730.1892125984251; "−9" 5.6 pt at x 188.05398425196853 y 732.9892125984252; " of the" 8 pt at x 194.53318425196852 y 730.1892125984251; "value, or not more than" 8 pt at x 128.12598425196853 y 719.7892125984251; "1 × 10" 8 pt at x 128.12598425196853 y 709.3892125984252; "−12" 5.6 pt at x 150.06998425196852 y 712.1892125984252; "." 8 pt at x 159.62918425196852 y 709.3892125984252
[phase80e] 1b criteria in a 40 mm cell: 4 lines: Numbers: pass when not / more than 1 × 10^−9 of the / value, or not more than / 1 × 10^−12.
[phase80e] 1c 79 distinct line keys (column 41, summary 6, text 32), 10 not-checked entries, 16 case notes: every one has a readable name
[phase80e] 1c e.g. Cal. point (M_PT), Ref. force Run 1 (M_F1), Ref. force Run 1 (M_F1); worst: U expanded (%) (M_U) at 40 kN
[phase80e] 1c C row 9 -> "40 kN", T row 1 -> "0 kN"; points per direction: 0 kN, 2 kN, 5 kN, 10 kN, 15 kN, 20 kN, 25 kN, 30 kN, 40 kN, 50 kN
[phase80e] 1c group notSplit/stored: T 400/400, C 400/400, largest 8.928331263018902e-11
[phase80e] 1c group notSplit/reported: T 120/120, C 120/120, largest null
[phase80e] 1c group summaryFields/stored: T 6/6, C 6/6, largest 0
[phase80e] 1c group reportTexts/reported: T 32/32, C 32/32, largest null
[phase80e] 1c group sums: stored 812 pass / 0 fail, reported 304 pass / 0 fail = run.counts {"stored":{"pass":812,"fail":0},"reported":{"pass":304,"fail":0}}; per direction {"T":558,"C":558}
[phase80e] 1c largest per group: notSplit 8.928331263018902e-11, summaryFields 0; overall 8.928331263018902e-11; run.worstRelativeDifference.value 8.928331263018902e-11; === true; exact lines 60
[phase80e] 1c parts copy calibrationResults/stored: T 80/80, C 80/80, largest 1.3051431411445081e-11
[phase80e] 1c parts copy calibrationResults/reported: T 60/60, C 60/60, largest null
[phase80e] 1c parts copy uncertaintyBudget/stored: T 280/280, C 280/280, largest 8.928331263018902e-11
[phase80e] 1c parts copy uncertaintyBudget/reported: T 20/20, C 20/20, largest null
[phase80e] 1c parts copy helperValues/stored: T 40/40, C 40/40, largest 0
[phase80e] 1c parts copy helperValues/reported: T 40/40, C 40/40, largest null
[phase80e] 1c parts copy summaryFields/stored: T 6/6, C 6/6, largest 0
[phase80e] 1c parts copy reportTexts/reported: T 32/32, C 32/32, largest null
[phase80e] whole draft PDF: 276 strings drawn, 28 raised tone marks, 0 plain marks after an upper vowel
[phase80e] whole signed PDF: 278 strings drawn, 30 raised tone marks, 0 plain marks after an upper vowel
[phase80e] 3 draft PDF: 235 texts drawn; 10 numbered headings in order; section 4 "ยังไม่ได้กรอก / Not filled in yet"
[phase80e] 3 signed PDF: 237 texts drawn; 10 numbered headings in order; section 4 "ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed)"
[phase80e] 3 draft with a value PDF: 235 texts drawn; 10 numbered headings in order; section 4 "PVR-2026-01 rev. B (Platform Validation Report, LIMS 2026)"
[phase80e] 4 HTML: 2 directions, 3 groups each, 1116 lines in row order
```

What the gate lines show:

- **1a.** In both weights the five raised marks (`uni0E48.small` … `uni0E4C.small`, ids 736, 739, 742, 745, 747) start
  at y 1007 (normal) / 1017 (bold). That is above the top of the upper vowels (952 / 966). The plain marks (735 … 746)
  start at 689 / 684, so they overlap the vowel; that is the cause of R68. Every advance width is 0. The test confirms
  each id by glyph name and height, as the prompt asks.
  - The drawn strings are, in order: the paragraph "ที่ ทั้ง กี่ ปี้", the paragraph "ก่อน", then one table row with
    the cells "ที่ ทั้ง" and "ก่อน".
  - "ที่" draws 460 754 736 (raised mark), "ทั้ง" 460 733 739 438, "กี่" 432 754 736 and "ปี้" 464 754 739.
    "ก่อน" draws 432 735 485 462: the plain mark, because there is no upper vowel.
  - The width of "ที่" is the same with and without the mapping. A second PDF made in the same test gets none of the
    five code points.
- **1b.**
  - Paragraph: "× 10" at 9 pt, then "−11" at 6.3 pt (70 %), 3.15 pt higher (0.35 em). The text then goes on at 9 pt
    on the first baseline.
  - Table cell: "8.93 × 10" at 8 pt and "−11" at 5.6 pt, 2.8 pt higher.
  - The criteria text in a 40 mm cell wraps into 4 lines, 10.4 pt apart. The raised exponents sit in lines 2 and 4,
    and the cell is laid out for 4 lines.
  - The minus is U+2212. U+207B is never written and no "e-11" is drawn.
- **1c.**
  - Every key of the 80A fixture resolves to a readable name: 79 distinct line keys (41 column, 6 summary, 32 text),
    the 10 not-checked entries and the 16 case notes.
  - Calibration points: C row 9 is "40 kN" and T row 1 is "0 kN". The first column by order of the first section
    is PT.
  - The four group rows add up exactly to `run.counts`: stored 812 / 0, reported 304 / 0, 558 lines per direction.
  - The largest relative difference over the groups equals `run.worstRelativeDifference.value` with `===`
    (8.928331263018902e-11). The 60 lines marked exact are left out.
  - The copy with parts gives calibrationResults, uncertaintyBudget and helperValues for the column lines, and no
    "not split" group.
- **Whole PDF.** In the real draft and signed PDFs, no plain tone mark follows an upper vowel (28 and 30 raised marks).
- None of the prompt's STOP conditions occurred.

## 5. The new fixture HTML

| Fixture HTML | Before (80D; run of 16:50) | Now (80E; final run of 20:02) |
|---|---|---|
| draft, `force-iso-7500-1-rev3_v2_full-results.html` | 421,252 B, `2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3` | **529,990 B**, **`BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42`** |
| signed | 421,441 B, `7E6AA46CEF234A7DAF6D7E5EB87830C83CFC36EBA76B3DF3CF47B80B24F8F7A0` | **530,179 B**, **`6AA31E579A104D146D724157D89A02C9066B80817C4914BA24DEAE9A7B721D81`** |

- Both columns come from the `[phase80a]` log lines of the two full runs. The 80A test builds each file and prints its
  size and SHA-256.
- The new values are the constants changed in §6.
- The draft file is 108,738 B larger. Each line now carries its readable name, its calibration point, the longer
  how-compared text and the relative difference.

The real PDFs from the 80B real test, before → now (for information):
- draft: 156,869 B / 3 pages → 144,071 B / 3 pages
- signed: 159,231 B / 4 pages → 145,588 B / 3 pages
- correction with a long Thai reason and a deviation: 166,487 B / 4 pages → 149,787 B / 3 pages

## 6. Changed lines of existing tests (Task 5, R67)

The permission (R67, owner): change existing 80A / 80B tests only where they lock the old report wording or structure.
Also allowed: the value of the HTML SHA-256 constant at `phase80dPlatformValidationField.test.tsx:392`.

How the changes below were found:
- Every changed line is shown as `git diff --no-index -U0` against the copy taken before any edit, with the file header
  lines left out. In `@@ -a,b +c,d @@`, the before lines are a … a+b−1 and the after lines are c … c+d−1.
- Each file's reasons come first, then its diff.
- No other existing test changed. The test files newer than the prompt are exactly these four and the new 80E file
  (§3).
- `phase80bVerificationReportPdfReal.test.ts` is byte-identical to its copy (`cmp`).

No assertion was dropped unless the thing it locked was removed from the report (Task 3, R61) or replaced in Tasks 2–4.
Each replacement asserts the new content as a literal.

### 6.1 `src/services/__tests__/phase80aReportContentHtml.test.ts` (446 → 449 lines)

| Before → after | What | Reason |
|---|---|---|
| :96 → :96 | `REPORT_LABELS` key count 69 → 82 | Task 2 adds 13 labels (§7). No key was removed or changed. The prompt names this lock (:54). |
| :143 → :143–145 | `c.worst` also has `name: 'U expanded (%)'` and `point: '40 kN'` | Task 2: every line, the worst included, now has a readable name and a calibration point, which both outputs use. value, direction, row and key are unchanged and still asserted. |
| :287–289 → :289–292 | `DRAFT_LAYOUT_LABELS`: the labels the draft HTML must print (asserted at :317) | Task 4 changed the HTML's columns, so six labels are no longer printed. A scratch check found 0 of each in the new draft HTML: `rows` (Not-checked table, now `calibrationPoints`), `colRow` (now `colPoint`), `colKey` (now `colItem`), `colCheck` (now `colHowCompared`), `checkStored` and `checkReported` (now `howNumbers` and `howText`). Added: those six replacements, `colRelativeDifference` and the three group headings the draft prints. The other 19 entries in these lines are kept, in the same order. |
| :323 → :326 | the comment | It describes the next line. |
| :325 → :328 | the HTML row of the worst line | Task 4: the calibration point "40 kN" replaces row "9". "U expanded (%) (M_U)" replaces the bare key. The difference "8.93 × 10&lt;sup&gt;−11&lt;/sup&gt;" replaces "8.928331263018902e-11". |

The scratch check is
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\cab8b948-096c-44b8-a396-36435df99330\scratchpad\render\gone.render.test.ts`.
It counts each label's escaped bilingual text in the new draft HTML: the six old labels 0 times each; for example,
`howNumbers` 812 times and `howText` 304 times.

```diff
@@ -96 +96 @@ describe('Task 1 - report labels', () => {
-    expect(Object.keys(REPORT_LABELS)).toHaveLength(69);
+    expect(Object.keys(REPORT_LABELS)).toHaveLength(82);
@@ -143 +143,3 @@ describe('Task 1 - report content (GATE)', () => {
-    expect(c.worst).toEqual({ value: 8.928331263018902e-11, direction: 'C', row: 9, key: 'M_U' });
+    expect(c.worst).toEqual({
+      value: 8.928331263018902e-11, direction: 'C', row: 9, key: 'M_U', name: 'U expanded (%)', point: '40 kN',
+    });
@@ -287,3 +289,4 @@ const DRAFT_LAYOUT_LABELS: ReportLabelKey[] = [
-  'worst', 'failedLines', 'none', 'notChecked', 'rows', 'caseNotes', 'appliesTo', 'deviations', 'signature',
-  'notSigned', 'draftBanner', 'allLines', 'colKind', 'colRow', 'colKey', 'colCheck', 'colExpected', 'colActual',
-  'colOutcome', 'colNote', 'kindColumn', 'kindSummary', 'kindText', 'checkStored', 'checkReported',
+  'worst', 'failedLines', 'none', 'notChecked', 'calibrationPoints', 'caseNotes', 'appliesTo', 'deviations',
+  'signature', 'notSigned', 'draftBanner', 'allLines', 'colKind', 'colPoint', 'colItem', 'colHowCompared',
+  'colExpected', 'colActual', 'colRelativeDifference', 'colOutcome', 'colNote', 'kindColumn', 'kindSummary',
+  'kindText', 'howNumbers', 'howText', 'groupNotSplit', 'groupSummaryFields', 'groupReportTexts',
@@ -323 +326 @@ describe('Task 3 - the full-results HTML file', () => {
-    // The worst difference, 1-based.
+    // The worst difference at its calibration point (row 9 = 40 kN), the key after its name, in × 10ⁿ form.
@@ -325 +328 @@ describe('Task 3 - the full-results HTML file', () => {
-      '<td>Compression (C)</td><td class="num">9</td><td>M_U</td><td class="num">8.928331263018902e-11</td>',
+      '<td>Compression (C)</td><td class="num">40 kN</td><td>U expanded (%) (M_U)</td><td class="num">8.93 × 10<sup>−11</sup></td>',
```

### 6.2 `src/services/__tests__/phase80bVerificationReportPdf.test.ts` (520 → 541 lines)

The test's fake jsPDF records every `text()` call and every autoTable call. In it a raised exponent shows inline
("10−11"), because a cell with a raised part reaches autoTable as the text of its runs. The fake has no font to
patch, so no tone mark is mapped there.

| Before → after | What | Reason |
|---|---|---|
| :189–190 → :189–190 | the two HTML SHA-256 constants | The 80A fixture HTML's bytes changed (Task 4; R56/R65 accepted this). The prompt names these lines (:55). The new values are in §5. |
| :238–242, :246, :248 → same lines | `expectedBodyRows`, its comment and formula, which count the PDF's table rows from the content | Section 1 no longer has the correction-no. row (R58: it is in the identity line) or the file-name row (R62: it is in section 10's text). Per case, section 3 has 6 rows and section 5 has one row per group (R59). Those replace the source / note / tolerance / result rows, the counts table (directions + total) and the worst table. The Not-checked table is gone (R61). The case-note places, deviations and signature terms are unchanged. |
| :261–262 → :261–262 | describe / it names | They named the old fingerprints. |
| :281, :285 → removed | the `correctionNo` row and the `fullResultsFile` row of section 1 | Task 3 §1 lists the rows: the correction no. is in the identity line (R58), and the file name is in the section 10 text (R62). |
| :293–294, :296 → :291–302, :304–305 | the SHA-256 and Get-FileHash checks | R62 changes the order: Thai text up to "(SHA-256):", the same in English, the SHA-256, then the Thai and English Get-FileHash sentences. The SHA-256 is still one `text()` call with all 64 characters (Task 3 §10). The literals are the approved wording with the file name filled in. :292–293 add that there is no correction-no. row and check the identity line (R58), exactly as written in Done when. The old `checkWithGetFileHash` sentence is no longer printed. |
| :299 → :308 | the test name | It named the counts, worst and not-checked tables. |
| :302–303 → :312 | the case id and title | They were two separate texts. Section 3's row is now "Reference case = {title} ({id})" (Task 3 §3, no bare code). |
| :307–315 → :315–319 | the tolerance row, the result row and the counts table, replaced by the acceptance-criteria row | Task 3 "Remove from the PDF": the old counts table and the raw "1e-9 / 1e-12". The criteria row is the approved TH and EN text with "1 × 10−9" and "1 × 10−12" (R60). The result is now the section 2 sentence. |
| :317–332 → :321–323 | the worst table, "failed lines: none" and the Not-checked table, replaced by the conclusion | Task 3 removes the separate worst table and the Not-checked table (R61). The conclusion is R63's pass form under heading 2. |
| :334–335 → :325–348 | the two not-checked rows, replaced by sections 5 and 6 and the R61 check | Section 5's table (R59) is asserted literally: groups, "pass / total", and the largest 8.93 × 10−11 for the numbers, "0" for the summary fields and "-" for texts. Section 6 shows "None", and there is no failed table (its first column is now Item). R61: no string in the PDF contains the not-checked label. |
| :342 → :355 | the case-note places head | Task 3 §7: Item / Direction / Calibration point. |
| :349, :351 → :362, :364 | the deviations and signature headings | The headings are numbered (R58 order; §8 choice 1). |
| :430, :432–433, :435–436 → :443, :445–446, :448–449 | body-row count: draft 60 → 50, signed 63 → 53 | The prompt names these lines (:56). Draft: 8 + (6 + 4 + 0 + 32) = 50. Signed: 3 more. |
| :455 → :468–469 | correction no. 2 | It is no longer a row. The identity line says "แก้ไขครั้งที่ 1 / correction 1" (R58, E2). |
| :458 → :472 | the correction's file name | It is now in section 10's text (R62). |
| :460 → :474 | 62 → 52 | The same count, plus the Supersedes and Reason rows. |
| :475–493 → :490–506 | the failed table | Task 3 §6 columns: Item, Direction, Calibration point, Expected, Application, Relative difference, Note. Item = "Ref. force Run 1 (M_F1)", point "0 kN". The expected value is 0, so the relative difference is "-". Expected, application and note are asserted as before. |
| :497–499 → :510–520 | the result row and the counts table | Removed, as above. Now asserted: R63's fail form and section 5's first row, with C 399 / 400. |
| :514, :516, :518 → :535, :537, :539 | indices into the failed row | The new column order: note [7] → [6], direction [0] → [1], application [6] → [4]. [2] stays '-', now the calibration point of a text line (Task 3 §6). |

```diff
@@ -189,2 +189,2 @@ function withRun(edit: (run: ReferenceCaseRun) => void, record: ValidationDossie
-const DRAFT_SHA256 = '2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3';
-const SIGNED_SHA256 = '7E6AA46CEF234A7DAF6D7E5EB87830C83CFC36EBA76B3DF3CF47B80B24F8F7A0';
+const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
+const SIGNED_SHA256 = '6AA31E579A104D146D724157D89A02C9066B80817C4914BA24DEAE9A7B721D81';
@@ -238,5 +238,5 @@ const tableWithHead = (b: Built, head: string[]): FakeTable => {
- * The autoTable body rows the content gives:
- *   record (8 + 1 if supersedes + 1 if correctionNo >= 2) + 1 (file name) + 1 (PDF generated)
- *   + per case: 4 (source, note, tolerance, result) + (directions + 1 total) + (1 if worst) + failed lines
- *     + not-checked entries + every case-note place
- *   + record deviations + 3 if signed (name, Position, date).
+ * The autoTable body rows the content gives (Phase 80E sections):
+ *   1. record (8 + 1 if supersedes + 1 if correctionNo >= 2; the 8 include PDF generated)
+ *   + per case: 3. 6 (case, source, note, directions, points, criteria) + 5. one per group
+ *     + 6. failed lines + 7. every case-note place
+ *   + 8. record deviations + 9. 3 if signed (name, Position, date).
@@ -246 +246 @@ function expectedBodyRows(content: ValidationReportContent): number {
-  let rows = 8 + (r.supersedes !== null ? 1 : 0) + (r.correctionNo >= 2 ? 1 : 0) + 1 + 1;
+  let rows = 8 + (r.supersedes !== null ? 1 : 0) + (r.correctionNo >= 2 ? 1 : 0);
@@ -248 +248 @@ function expectedBodyRows(content: ValidationReportContent): number {
-    rows += 4 + (c.perDirection.length + 1) + (c.worst === null ? 0 : 1) + c.failedLines.length + c.notChecked.length;
+    rows += 6 + c.groups.length + c.failedLines.length;
@@ -261,2 +261,2 @@ beforeEach(() => {
-describe('Task 1c.a - the 80A fixtures give the 80A fingerprints', () => {
-  it('draft 2496A4E8...DEC3, signed 7E6AA46C...F7A0', async () => {
+describe('Task 1c.a - the 80A fixtures give the 80E fingerprints', () => {
+  it('draft BB0F0F94...BB42, signed 6AA31E57...1D81', async () => {
@@ -281 +280,0 @@ describe('Task 1c.b - the draft PDF', () => {
-      [L('correctionNo'), '1'],
@@ -285 +283,0 @@ describe('Task 1c.b - the draft PDF', () => {
-      [bilingual(PDF_LABELS.fullResultsFile), 'force-iso-7500-1-rev3_v2_full-results.html'],
@@ -293,2 +291,12 @@ describe('Task 1c.b - the draft PDF', () => {
-    // The SHA-256: its label, then one text() call with all 64 characters exactly.
-    expect(after(b, bilingual(PDF_LABELS.fullResultsSha256))).toBe(DRAFT_SHA256);
+    // R58: the correction no. is in the bold identity line, not a row.
+    expect(rows.some((r) => r[0] === L('correctionNo'))).toBe(false);
+    expect(texts(b)).toContain('Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)');
+    // Section 10 (R62): the file name in the text, then the SHA-256 as one text() call with all 64 characters
+    // exactly, then the Get-FileHash sentence; Thai then English.
+    const file = 'force-iso-7500-1-rev3_v2_full-results.html';
+    const thBefore = `ไฟล์ ${file} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256):`;
+    const enBefore = `The file ${file} holds every comparison result. It opens in a web browser without signing in. File fingerprint (SHA-256):`;
+    const thAfter = `ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash ${file} ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน`;
+    const enAfter = `If the file is changed by even one character, the fingerprint changes. To check: on Windows, open PowerShell and type Get-FileHash ${file}; the value must equal the value above and the value shown in the application.`;
+    expect(after(b, thBefore)).toBe(enBefore);
+    expect(after(b, enBefore)).toBe(DRAFT_SHA256);
@@ -296 +304,2 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(texts(b)).toContain(bilingual(PDF_LABELS.checkWithGetFileHash));
+    expect(after(b, DRAFT_SHA256)).toBe(thAfter);
+    expect(after(b, thAfter)).toBe(enAfter);
@@ -299 +308 @@ describe('Task 1c.b - the draft PDF', () => {
-  it('the case: counts per direction, worst, no failed line, 10 not checked, R6 in English and Thai, 16 notes', async () => {
+  it('the case: scope, results by part of work, no failed line, no not-checked table, R6 in English and Thai, 16 notes', async () => {
@@ -302,2 +310,0 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(texts(b)).toContain(`${L('referenceCase')}: force-iso-7500-1-rev3-case-1`);
-    expect(texts(b)).toContain(c.caseTitle);
@@ -304,0 +312 @@ describe('Task 1c.b - the draft PDF', () => {
+    expect(rows).toContainEqual([L('referenceCase'), `${c.caseTitle} (force-iso-7500-1-rev3-case-1)`]);
@@ -307,9 +315,5 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(rows).toContainEqual([L('tolerance'), `${String(c.tolerance.relative)} / ${String(c.tolerance.absolute)}`]);
-    expect(rows).toContainEqual([L('result'), L('pass')]);
-
-    const counts = tableWithHead(b, [L('direction'), L('storedCheck'), L('reportedCheck'), L('total')]);
-    expect(counts.head[1]).toEqual([L('pass'), L('fail'), L('pass'), L('fail')]);
-    expect(counts.body).toEqual([
-      ['Tension (T)', '406', '0', '152', '0', '558'],
-      ['Compression (C)', '406', '0', '152', '0', '558'],
-      [L('total'), '812', '0', '304', '0', '1116'],
+    // R60: the tolerance in × 10ⁿ form inside the approved criteria text (the fake shows the power inline).
+    expect(rows).toContainEqual([
+      bilingual(PDF_LABELS.acceptanceCriteria),
+      'ค่าตัวเลข: ผ่านเมื่อต่างจากค่าอ้างอิงไม่เกิน 1 × 10−9 ของค่านั้น หรือไม่เกิน 1 × 10−12; ค่าที่ต้องตรงทุกหลัก (เช่น class, CMC): ต้องเท่ากัน; ข้อความที่แสดงในบันทึก: ต้องตรงทุกตัวอักษร\n' +
+        'Numbers: pass when the difference from the reference value is not more than 1 × 10−9 of the value, or not more than 1 × 10−12; values compared exactly (e.g. class, CMC): must be equal; text shown in the record: must match character for character.',
@@ -317,16 +321,3 @@ describe('Task 1c.b - the draft PDF', () => {
-
-    const worst = tableWithHead(b, [L('direction'), L('colRow'), L('colKey'), L('worst')]);
-    expect(worst.body).toEqual([['Compression (C)', '9', 'M_U', '8.928331263018902e-11']]);
-
-    expect(after(b, L('failedLines'))).toBe(L('none'));
-    expect(tables(b).some((t) => t.head[0]?.[0] === L('direction') && t.head[0]?.includes(L('colExpected')))).toBe(false);
-
-    const notChecked = tableWithHead(b, [L('direction'), L('colKind'), L('colKey'), L('rows')]);
-    expect(notChecked.body).toHaveLength(10);
-    expect(notChecked.body).toEqual(
-      c.notChecked.map((e) => [
-        e.direction === 'T' ? 'Tension (T)' : 'Compression (C)',
-        e.kind === 'column' ? L('kindColumn') : L('kindSummary'),
-        e.key,
-        e.rows === null ? '-' : e.rows.join(', '),
-      ]),
+    // R63: the conclusion right under section 2's heading.
+    expect(after(b, `2. ${bilingual(PDF_LABELS.sectionConclusion)}`)).toBe(
+      'ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ (1116 จาก 1116 รายการ) / Result: PASS — the application matched the reference values in every item checked (1116 of 1116).',
@@ -334,2 +325,24 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(notChecked.body).toContainEqual(['Tension (T)', L('kindColumn'), 'M_CLSN', '1, 2, 3, 4, 5, 6, 7, 8, 9, 10']);
-    expect(notChecked.body).toContainEqual(['Compression (C)', L('kindSummary'), 'CLSN', '-']);
+
+    // R59: section 5, "pass / total" per direction; the numbers' largest is the run's worst, 8.93 × 10⁻¹¹.
+    const parts = tableWithHead(b, [
+      bilingual(PDF_LABELS.colPartOfWork),
+      L('colHowCompared'),
+      'Tension (T)',
+      'Compression (C)',
+      L('worst'),
+    ]);
+    expect(parts.body).toEqual([
+      [L('groupNotSplit'), L('howNumbers'), '400 / 400', '400 / 400', '8.93 × 10−11'],
+      [L('groupNotSplit'), L('howText'), '120 / 120', '120 / 120', '-'],
+      [L('groupSummaryFields'), L('howNumbers'), '6 / 6', '6 / 6', '0'],
+      [L('groupReportTexts'), L('howText'), '32 / 32', '32 / 32', '-'],
+    ]);
+
+    expect(after(b, `6. ${bilingual(PDF_LABELS.sectionFailedItems)}`)).toBe(L('none'));
+    expect(tables(b).some((t) => t.head[0]?.[0] === L('colItem') && t.head[0]?.includes(L('colExpected')))).toBe(false);
+
+    // R61: no not-checked table and no mention of it.
+    for (const s of strings(b)) {
+      expect(s).not.toContain(REPORT_LABELS.notChecked.th);
+      expect(s).not.toContain(REPORT_LABELS.notChecked.en);
+    }
@@ -342 +355 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(notes.head[1]).toEqual([L('direction'), L('colKind'), L('colKey'), L('colRow')]);
+    expect(notes.head[1]).toEqual([L('colItem'), L('direction'), L('colPoint')]);
@@ -349 +362 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(after(b, L('deviations'))).toBe(L('none'));
+    expect(after(b, `8. ${L('deviations')}`)).toBe(L('none'));
@@ -351 +364 @@ describe('Task 1c.b - the draft PDF', () => {
-    expect(after(b, L('signature'))).toBe(L('notSigned'));
+    expect(after(b, `9. ${L('signature')}`)).toBe(L('notSigned'));
@@ -430 +443 @@ describe('Task 1c.e - the 1116 lines are not printed (R41)', () => {
-  it('draft: 60 body rows = 8 + 1 + 1 + (4 + 3 + 1 + 0 + 10 + 32); signed: 63', async () => {
+  it('draft: 50 body rows = 8 + (6 + 4 + 0 + 32); signed: 53', async () => {
@@ -432,2 +445,2 @@ describe('Task 1c.e - the 1116 lines are not printed (R41)', () => {
-    expect(expectedBodyRows(b.content)).toBe(60);
-    expect(bodyRows(b)).toHaveLength(60);
+    expect(expectedBodyRows(b.content)).toBe(50);
+    expect(bodyRows(b)).toHaveLength(50);
@@ -435,2 +448,2 @@ describe('Task 1c.e - the 1116 lines are not printed (R41)', () => {
-    expect(expectedBodyRows(s.content)).toBe(63);
-    expect(bodyRows(s)).toHaveLength(63);
+    expect(expectedBodyRows(s.content)).toBe(53);
+    expect(bodyRows(s)).toHaveLength(53);
@@ -455 +468,2 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(rows).toContainEqual([L('correctionNo'), '2']);
+    // R58, owner ruling 2A: correction no. 2 is "correction 1" in the identity line.
+    expect(texts(b)).toContain('Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, แก้ไขครั้งที่ 1 / version 2, correction 1 (force-iso-7500-1-rev3_v2_c2)');
@@ -458 +472 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(rows).toContainEqual([bilingual(PDF_LABELS.fullResultsFile), 'force-iso-7500-1-rev3_v2_c2_full-results.html']);
+    expect(texts(b).some((t) => t.startsWith('ไฟล์ force-iso-7500-1-rev3_v2_c2_full-results.html '))).toBe(true);
@@ -460 +474 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(expectedBodyRows(b.content)).toBe(62);
+    expect(expectedBodyRows(b.content)).toBe(52);
@@ -475,0 +490 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
+      L('colItem'),
@@ -477,4 +492 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-      L('colKind'),
-      L('colRow'),
-      L('colKey'),
-      L('colCheck'),
+      L('colPoint'),
@@ -482,0 +495 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
+      L('colRelativeDifference'),
@@ -484,0 +498 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
+    // C M_F1 at 0 kN: expected 0, so no relative difference ("-").
@@ -486,0 +501 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
+        'Ref. force Run 1 (M_F1)',
@@ -488,4 +503 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-        L('kindColumn'),
-        String(line.row),
-        line.key,
-        L('checkStored'),
+        '0 kN',
@@ -493,0 +506 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
+        '-',
@@ -497,3 +510,11 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(bodyRows(b)).toContainEqual([L('result'), L('fail')]);
-    const counts = tableWithHead(b, [L('direction'), L('storedCheck'), L('reportedCheck'), L('total')]);
-    expect(counts.body[1]).toEqual(['Compression (C)', '405', '1', '152', '0', '558']);
+    expect(after(b, `2. ${bilingual(PDF_LABELS.sectionConclusion)}`)).toBe(
+      'ผลการตรวจ: ไม่ผ่าน — 1 รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / Result: FAIL — 1 items did not match the reference values; see section 6.',
+    );
+    const parts = tableWithHead(b, [
+      bilingual(PDF_LABELS.colPartOfWork),
+      L('colHowCompared'),
+      'Tension (T)',
+      'Compression (C)',
+      L('worst'),
+    ]);
+    expect(parts.body[0].slice(0, 4)).toEqual([L('groupNotSplit'), L('howNumbers'), '400 / 400', '399 / 400']);
@@ -514 +535 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    const failedRow = bodyRows(b).find((row) => row[7]?.endsWith(`${L('defectReportedText')}: got <nothing>`));
+    const failedRow = bodyRows(b).find((row) => row[6]?.endsWith(`${L('defectReportedText')}: got <nothing>`));
@@ -516 +537 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(failedRow![0]).toBe('Tension (T)');
+    expect(failedRow![1]).toBe('Tension (T)');
@@ -518 +539 @@ describe('Task 1c.f - a correction record and a record with one failed line', ()
-    expect(failedRow![6]).toBe(L('noValue'));
+    expect(failedRow![4]).toBe(L('noValue'));
```

### 6.3 `src/services/__tests__/phase80bReportDownloads.test.tsx` (370 → 370 lines)

| Before → after | What | Reason |
|---|---|---|
| :130–131 → :130–131 | the two HTML SHA-256 constants | As in 6.2. The prompt names these lines (:55). |
| :254 → :254 | the test name | It gave the old size. |
| :260 → :260 | the downloaded byte count, 421252 → 529990 | The new draft fixture HTML's size (§5). The test still compares the downloaded bytes with the fingerprinted bytes. |
| :348 → :348 | the test name | It named the old signed fingerprint. |

Not changed: the comment at :135, "Building the 420 kB file, its SHA-256 and the PDF flow can pass waitFor's 1 s
default …". It locks nothing (§8, choice 15).

```diff
@@ -130,2 +130,2 @@ function signedRecord(): ValidationDossier {
-const DRAFT_SHA256 = '2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3';
-const SIGNED_SHA256 = '7E6AA46CEF234A7DAF6D7E5EB87830C83CFC36EBA76B3DF3CF47B80B24F8F7A0';
+const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
+const SIGNED_SHA256 = '6AA31E579A104D146D724157D89A02C9066B80817C4914BA24DEAE9A7B721D81';
@@ -254 +254 @@ describe('Task 3 - the fingerprint and the downloads on the Template Validation
-  it('b. the HTML button downloads exactly the fingerprinted bytes (421,252 B, same SHA-256) under its name', async () => {
+  it('b. the HTML button downloads exactly the fingerprinted bytes (529,990 B, same SHA-256) under its name', async () => {
@@ -260 +260 @@ describe('Task 3 - the fingerprint and the downloads on the Template Validation
-    expect(bytes.length).toBe(421252);
+    expect(bytes.length).toBe(529990);
@@ -348 +348 @@ describe('Task 3 - the fingerprint and the downloads on the Template Validation
-  it('e. the signed record shows 7E6AA46C...F7A0', async () => {
+  it('e. the signed record shows 6AA31E57...1D81', async () => {
```

### 6.4 `src/services/__tests__/phase80dPlatformValidationField.test.tsx` (706 → 706 lines)

| Before → after | What | Reason |
|---|---|---|
| :392 → :392 | the value of `DRAFT_SHA256` only | Allowed by Task 5 and E4: the draft fixture HTML's new SHA-256 (§5). The test still checks that the Platform field leaves the HTML unchanged (:393–395). |

Not changed: the comment at :547, "Building the 420 kB file and its SHA-256 can pass waitFor's 1 s default …". The
permission for this file covers only :392's value.

```diff
@@ -392 +392 @@ describe('Task 3 - the full-results file is unchanged by the field', () => {
-      const DRAFT_SHA256 = '2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3';
+      const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
```

## 7. The draft PDF's section 5 table and section 2 sentence; the new labels

These were built from the 80A draft fixture with the code as it is now, by the scratch test
`C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\cab8b948-096c-44b8-a396-36435df99330\scratchpad\render\table.render.test.ts`
(run 20:14). The lines below are copied from its output, `…\scratchpad\render\table.txt`. Here the exponent is written
with `<sup>`; the PDF draws it as raised text (§4, 1b).

**Section 5 (draft fixture)**

| ส่วนของงาน / Part of work | วิธีเทียบ / How compared | Tension (T) | Compression (C) | ผลต่างสัมพัทธ์มากที่สุด / Largest relative difference |
|---|---|---:|---:|---:|
| ยังไม่แบ่งส่วน / Not split into parts | ค่าตัวเลข (ตามเกณฑ์ยอมรับ) / Numbers (within the acceptance criteria) | 400 / 400 | 400 / 400 | 8.93 × 10<sup>−11</sup> |
| ยังไม่แบ่งส่วน / Not split into parts | ข้อความที่แสดงในบันทึก (ตรงทุกตัวอักษร) / Text shown in the record (character for character) | 120 / 120 | 120 / 120 | - |
| ค่าสรุป / Summary fields | ค่าตัวเลข (ตามเกณฑ์ยอมรับ) / Numbers (within the acceptance criteria) | 6 / 6 | 6 / 6 | 0 |
| ข้อความรายงาน / Report texts | ข้อความที่แสดงในบันทึก (ตรงทุกตัวอักษร) / Text shown in the record (character for character) | 32 / 32 | 32 / 32 | - |

**Section 2, the sentence** (the pass form; the counts are over all lines of all cases):

> ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ (1116 จาก 1116 รายการ) / Result: PASS — the application matched the reference values in every item checked (1116 of 1116).

How the real draft PDF draws these. The text operations were read by
`…\scratchpad\render\sections.render.test.ts`, run 20:10, 3 pages, 144,071 B.

- Section 5:
  - Page 1 ends after section 4, and section 5 starts at the top of page 2, kept whole with its heading.
  - Header cells are bold 8 pt and body cells 8 pt. Long cells wrap inside the cell, e.g. "Compression / (C)" in the
    head.
  - "8.93 × 10" is drawn at 8 pt and "−11" at 5.6 pt, 2.8 pt higher.
- Section 2:
  - The sentence is drawn bold 10 pt on two lines, broken after "Result: PASS — the".
  - Then come the existing heading "ข้อจำกัดของหลักฐาน / What this case shows" and the R6 statement: the stored
    English, then the Thai.

**The identity line** (bold, under the title). It is the text Done when gives:

> Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)

**All new labels, as coded.** There are 30: 13 in `REPORT_LABELS` (`reportLabels.ts:112-127`) and 17 in `PDF_LABELS`
(`pdfLabels.ts:23-60`).

How they were compared. The scratch test `…\scratchpad\render\wording.render.test.ts` (run 20:10) took each label from
the code and the matching text from the "Wording" section of this phase's prompt file, and compared them code point
by code point. `platformNotStated` was compared with Done when 2, where it stands on one line.

How the text column below is written:
- Most labels are shown as the code prints them: "ไทย / English" (`bilingual`).
- The two long texts are shown as printed: TH and EN separately.
- `groupUncertaintyBudget` is coded `{ th: 'Uncertainty budget', en: 'Uncertainty budget' }` and printed once
  (`bilingualOnce`).

| Label | Text, as coded | Code points | Compared |
|---|---|---:|---|
| `REPORT_LABELS.colItem` | รายการ / Item | 13 | SAME (vs Wording) |
| `REPORT_LABELS.colPoint` | จุดสอบเทียบ / Calibration point | 31 | SAME (vs Wording) |
| `REPORT_LABELS.colRelativeDifference` | ผลต่างสัมพัทธ์ / Relative difference | 36 | SAME (vs Wording) |
| `REPORT_LABELS.colHowCompared` | วิธีเทียบ / How compared | 24 | SAME (vs Wording) |
| `REPORT_LABELS.howNumbers` | ค่าตัวเลข (ตามเกณฑ์ยอมรับ) / Numbers (within the acceptance criteria) | 69 | SAME (vs Wording) |
| `REPORT_LABELS.howText` | ข้อความที่แสดงในบันทึก (ตรงทุกตัวอักษร) / Text shown in the record (character for character) | 92 | SAME (vs Wording) |
| `REPORT_LABELS.groupCalibrationResults` | ผลการสอบเทียบ / Calibration results | 35 | SAME (vs Wording) |
| `REPORT_LABELS.groupUncertaintyBudget` | Uncertainty budget | 18 | SAME (vs Wording) |
| `REPORT_LABELS.groupHelperValues` | ค่าช่วยคำนวณ / Helper values | 28 | SAME (vs Wording) |
| `REPORT_LABELS.groupNotSplit` | ยังไม่แบ่งส่วน / Not split into parts | 37 | SAME (vs Wording) |
| `REPORT_LABELS.groupSummaryFields` | ค่าสรุป / Summary fields | 24 | SAME (vs Wording) |
| `REPORT_LABELS.groupReportTexts` | ข้อความรายงาน / Report texts | 28 | SAME (vs Wording) |
| `REPORT_LABELS.calibrationPoints` | จุดสอบเทียบ / Calibration points | 32 | SAME (vs Wording) |
| `PDF_LABELS.sectionIdentification` | ข้อมูลระบุ / Identification | 27 | SAME (vs Wording) |
| `PDF_LABELS.sectionConclusion` | ผลสรุป / Conclusion | 19 | SAME (vs Wording) |
| `PDF_LABELS.sectionScope` | ขอบเขตการตรวจ / Scope of the check | 34 | SAME (vs Wording) |
| `PDF_LABELS.sectionPlatform` | รายงาน Platform Validation ที่อ้างอิง / Platform Validation Report relied on | 76 | SAME (vs Wording) |
| `PDF_LABELS.sectionResultsByPart` | ผลแยกตามส่วนของงาน / Results by part of work | 44 | SAME (vs Wording) |
| `PDF_LABELS.sectionFailedItems` | รายการที่ไม่ผ่าน / Failed items | 31 | SAME (vs Wording) |
| `PDF_LABELS.sectionAttachedFile` | ไฟล์แนบ / Attached file | 23 | SAME (vs Wording) |
| `PDF_LABELS.colPartOfWork` | ส่วนของงาน / Part of work | 25 | SAME (vs Wording) |
| `PDF_LABELS.acceptanceCriteria` | เกณฑ์ยอมรับ / Acceptance criteria | 33 | SAME (vs Wording) |
| `PDF_LABELS.acceptanceCriteriaText.th` | ค่าตัวเลข: ผ่านเมื่อต่างจากค่าอ้างอิงไม่เกิน {relative} ของค่านั้น หรือไม่เกิน {absolute}; ค่าที่ต้องตรงทุกหลัก (เช่น class, CMC): ต้องเท่ากัน; ข้อความที่แสดงในบันทึก: ต้องตรงทุกตัวอักษร | 186 | SAME (vs Wording) |
| `PDF_LABELS.acceptanceCriteriaText.en` | Numbers: pass when the difference from the reference value is not more than {relative} of the value, or not more than {absolute}; values compared exactly (e.g. class, CMC): must be equal; text shown in the record: must match character for character. | 249 | SAME (vs Wording) |
| `PDF_LABELS.conclusionPass` | ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ ({ผ่าน} จาก {ทั้งหมด} รายการ) / Result: PASS — the application matched the reference values in every item checked ({passed} of {total}). | 203 | SAME (vs Wording) |
| `PDF_LABELS.conclusionFail` | ผลการตรวจ: ไม่ผ่าน — {n} รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / Result: FAIL — {n} items did not match the reference values; see section 6. | 139 | SAME (vs Wording) |
| `PDF_LABELS.attachedFileText.th` | ไฟล์ {ชื่อไฟล์} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256): {ค่า} ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash {ชื่อไฟล์} ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน | 313 | SAME (vs Wording) |
| `PDF_LABELS.attachedFileText.en` | The file {name} holds every comparison result. It opens in a web browser without signing in. File fingerprint (SHA-256): {value}. If the file is changed by even one character, the fingerprint changes. To check: on Windows, open PowerShell and type Get-FileHash {name}; the value must equal the value above and the value shown in the application. | 345 | SAME (vs Wording) |
| `PDF_LABELS.firstIssue` | ฉบับแรก / First issue | 21 | SAME (vs Wording) |
| `PDF_LABELS.correctionN` | แก้ไขครั้งที่ {n} / Correction {n} | 34 | SAME (vs Wording) |
| `PDF_LABELS.platformNotStated` | ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed) | 79 | SAME (vs Done when 2) |
| `PDF_LABELS.platformNotFilled` | ยังไม่ได้กรอก / Not filled in yet | 33 | SAME (vs Wording) |

The summary lines of the same run:

```
[wording] all 30 new labels the same as the prompt: true
[wording] REPORT_LABELS before 69 keys, now 82; changed or removed: []; added 13: colItem, colPoint, colRelativeDifference, colHowCompared, howNumbers, howText, groupCalibrationResults, groupUncertaintyBudget, groupHelperValues, groupNotSplit, groupSummaryFields, groupReportTexts, calibrationPoints
[wording] PDF_LABELS before 4 keys, now 21; changed or removed: []; added 17: sectionIdentification, sectionConclusion, sectionScope, sectionPlatform, sectionResultsByPart, sectionFailedItems, sectionAttachedFile, colPartOfWork, acceptanceCriteria, acceptanceCriteriaText, conclusionPass, conclusionFail, attachedFileText, firstIssue, correctionN, platformNotStated, platformNotFilled
[wording] new keys listed here = added keys: true
```

**Result: all 30 new labels are character for character the same as the approved wording.** The table has 32 rows
because the two long texts each have a TH row and an EN row. Compared with the copies taken before any edit, no
existing key was changed or removed: `REPORT_LABELS` went from 69 to 82 keys and `PDF_LABELS` from 4 to 21.

## 8. Prompt errors found, and choices the prompt did not decide

### Errors in the prompt

I checked each one in the file it points to. I did not stop for them: each is a line number, the text it points to
was found without doubt, and nothing built depends on the number. If errors like these should also stop the work,
please say so for the next prompt.

1. :15 and :67 put rulings R57–R68 at `docs/PHASE_80D_STATUS.md` lines 98-158. They are at :109–169: the heading at
   :109, R57 at :111, R68 at :163–169. Lines 98–108 are the end of the 80C section. I also read the 80E rulings
   E1–E4 (:38–47) and R72 (:73).
2. :38 puts the engine's comment on the worst value at `referenceCaseComparison.ts:131-132`. It is at :133, and the
   field is at :134.
3. Indirect, not wrong: :34 cites `fixtures/forceIso7500Template.ts:164` for the PT column. That line is the PT
   column, but it belongs to the base Force template.
   - The 80A fixture uses `FORCE_REV3_TEMPLATE`. Its columns come from `FORCE_REV3_COLUMNS`
     (`forceIso7500Rev3Template.ts:61-62`), which come from `FORCE_CERT_COLUMNS`
     (`forceIso7500CertificateTemplate.ts:40-41`), which come from `FORCE_COLUMNS`.
   - The gate checks in the fixture itself that PT is the first column by order (§4, 1c).

The other stated facts I relied on were checked and are right. Among them:
- the five files' line counts;
- the anchors in the PDF builder and the HTML builder, checked against the copies taken before any edit;
- `DOVERALL`;
- the 60 exact comparisons;
- the worst value at C row 9 = 40 kN;
- jsPDF :22049 / :22841 and `registerThaiFont` :96;
- the two font SHA-256 values and the glyph ids.

The prompt left advance width 0 unverified for the other marks. The gate shows 0 for all ten glyphs in both weights.

### Choices the prompt did not decide

1. **Heading numbers.** Headings are numbered "1. " to "10. ". The Wording gives the numbers but not how they are
   written. Section 2 can then say "see section 6" (R63).
2. **Section 3, directions row.** It uses the existing `direction` label, "ทิศทาง / Direction", which is singular.
   No plural label was approved.
3. **Section 5 table.**
   - The direction columns are headed by the direction name only ("Tension (T)").
   - A direction with no line in a group prints "-".
   - A largest difference of exactly 0 prints "0" (the summary fields).
4. **"1 items".** The fail sentence keeps the approved "{n} items" for 1 too. No singular form was approved.
5. **Identity line case.** "first issue" and "correction {n}" are written lower-case after "version {v},", as the
   prompt's pattern and Done when show. The approved labels start with a capital ("First issue",
   "Correction {n}"). Their text is not changed; only the identity line prints them lower-case.
6. **"Uncertainty budget".** The Wording gives it in one language, so it is printed once (`bilingualOnce`), not
   "Uncertainty budget / Uncertainty budget".
7. **Section 10 order.**
   1. the whereEvidence sentence;
   2. the Thai text up to "(SHA-256):";
   3. the English text up to "(SHA-256):";
   4. the SHA-256 on its own line, bold 11 pt, in one `text()` call;
   5. the rest of the Thai;
   6. the rest of the English.

   In the approved English the rest starts with a full stop: "{value}. If the file …". That full stop is not
   printed, because the SHA-256 stands on its own line. The label text is unchanged.
8. **More than one case.**
   - Section 2 gives each case's "What this case shows" with the case's name.
   - Section 3 has one table per case, and its first row names the case.
   - In sections 5, 6 and 7, each case's part starts with a heading "Reference case: {title} ({id})".
   - The acceptance criteria cell holds the Thai text, then the English on a new line.
9. **Raised tone marks.**
   - The PDF's ToUnicode map gives the real tone marks (U+0E48 …) for the five raised glyphs, so text copied or
     searched in the PDF is normal Thai.
   - When the font cannot be patched (the helvetica fallback, or the tests' fake jsPDF), the text passes unchanged
     and nothing is reported.
10. **Page layout.** A table's head is kept with its first body row, and section 5 is kept whole with its heading. In
    the draft this leaves white space at the foot of page 1, after section 4.
11. **HTML tables.**
    - The failed-lines table has Direction, then the new line columns.
    - The Not-checked table's columns are now Direction | Kind | Item | Calibration points. They were Direction |
      Kind | Key | Rows. A summary entry prints "-".
12. **HTML numbers.** The worst value and each relative difference use × 10ⁿ with `<sup>`. The HTML's tolerance row
    keeps the raw "1e-9 / 1e-12": R60 is about the PDF, and Task 4 keeps every section as it is apart from the listed
    changes.
13. **Old PDF labels.** `fullResultsFile`, `fullResultsSha256` and `checkWithGetFileHash` are no longer printed. They
    are kept, because no key may be deleted.
14. **U+2099 (subscript n) is not in Sarabun.**
    - It occurs in the FN report text "Maximum force note": in the template (`forceIso7500CertificateTemplate.ts:19`,
      `:123`) and in the case's expected texts (`forceIso7500Rev3Case1.ts:1877`, `:3405`, where it is written as an
      escape).
    - jsPDF leaves out a character above U+00FF that the font lacks (`utf8TextFunction`, `jspdf.es.js:22063-22067`).
      So "Fₙ = …" would print as "F = …", and the rest of the line is still drawn.
    - A missing character below U+0100 behaves differently: `pdfEscape16` ends the string there (:21853-21855).
    - The PDF prints a text line's expected and application values only in section 6, when that line fails. On the
      fixture it passes, so the PDF never prints it. The HTML is not affected.
    - Not fixed, because the font files are not to be changed. The 80B PDF behaved the same way.
15. **Test names and comments.** Test names and one comment were changed where they state an old asserted value
    (all listed in §6). Two comments that say "420 kB" were left: `phase80bReportDownloads.test.tsx:135` and
    `phase80dPlatformValidationField.test.tsx:547`. They are now out of date (the file is about 530 kB), but they lock
    nothing, and the permission for the 80D file covers only :392's value.
16. **Refusals.** The content builder throws, so a wrong report is never drawn, when:
    - a key has no readable name;
    - a column has an unknown part of work;
    - the groups' largest difference is not `===` the run's worst value.
17. **The test permission.** R67 (`PHASE_80D_STATUS.md:161-162`) says the prompt "names each one". The prompt names
    the test files and some lines: 80A :96, the SHA-256 constants and 80B :432-460. Most lines in §6 are not named.
    They fall under Task 5's general rule: change tests "only where they lock the old report wording or structure".
    I took Task 5 as the permission. Please confirm in VERIFY that every line in §6 is such a lock.

## 9. What the owner must check (Done when)

Nothing is committed, pushed or deployed. This phase changes only app code under `src/` (no rules, no functions).

To see it on the app, either:
- deploy hosting; or
- run the dev server from `C:\Users\seela\Desktop\LIMS-New` as usual. It was not running at the end of this session.

On the Template Validation page, open the signed Force ISO 7500-1 Rev.3 v2 record, then download the PDF and the
HTML.

1. The PDF shows sections 1–10 in order. The bold identity line under the title reads
   "Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)".
2. Section 2 reads "ผลการตรวจ: ผ่าน … (1116 จาก 1116 รายการ)".
3. No code stands alone: every code is in brackets after its name.
4. Numbers like 8.93 × 10⁻¹¹ have a raised exponent: section 5's largest difference, and section 3's
   1 × 10⁻⁹ and 1 × 10⁻¹².
5. There is no "Not checked" table and no mention of what was not checked.
6. Section 4 reads "ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed)".
7. Section 5 has the rows "ยังไม่แบ่งส่วน / Not split into parts" (twice: numbers and text),
   "ค่าสรุป / Summary fields" and "ข้อความรายงาน / Report texts".
8. Section 10's SHA-256 equals the value on the screen and the Get-FileHash of the downloaded HTML. If the browser
   saved the file to Downloads, in PowerShell:

   ```powershell
   Get-FileHash "$HOME\Downloads\force-iso-7500-1-rev3_v2_full-results.html"
   ```

   The value is the real record's own. Do not expect the test fixture's 6AA31E57…: the fixture record has made-up
   dates and a made-up signer.
9. By eye: in "ที่" and "ทั้งบันทึก" the tone mark stands above the vowel, not on it. This is the part the tests
   cannot see. Not fixed, by ruling E3: an upper vowel over ป ฝ ฟ may still touch the tall stroke (e.g. "เปิด").
10. The HTML opens in the browser. Inside each direction the lines are grouped by part of work (on v2: "Not split into
    parts", "Summary fields", "Report texts"), then by calibration point ("40 kN"). There is a Relative difference
    column.
11. Done when 4, a draft on a template with parts showing the three parts, is proven by the gate (§4, 1c, the
    "parts copy" lines). No screen check is needed.
