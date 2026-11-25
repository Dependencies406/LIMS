# Phase 80A — Result: report content and the full-results HTML file

Date: 2026-11-12 · Branch `feature/trace-ui` at 4cf4cb4 · main folder `C:\Users\seela\Desktop\LIMS-New`
Nothing committed, nothing deployed, no Firestore access, no screen work.

## 1. Pre-work

- `git branch`: `* feature/trace-ui` (others present: `claude/phase-75-email-code-login-5aad3b` (`+`, checked out in the
  worktree), `feature/analysis-module`, `feature/calculation-trace`, `feature/ci-test-gate`, `feature/data-recorder`,
  `master`, `recovery-before-20251128-113145`, `recovery/20251128-115142`).
- `git rev-parse HEAD`: `4cf4cb45941e25dcc5103cdd4477aa9ce048e5c0`.
- `git worktree list` (two, as expected; the second was not touched):
  - `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b]
- `git status --short`: 106 entries before the phase (the uncommitted work of earlier phases); `git diff --stat`:
  `30 files changed, 996 insertions(+), 466 deletions(-)`.
- node processes:
  - PID 4420 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - PID 34908 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  - Nothing runs from `LIMS-New-Backup`. (The dev server is irrelevant to this phase: no screen change.)
- Node v22.15.0; TypeScript 5.8.3; vitest 3.2.7.

## 2. Test counts

| Run | Files | Tests | Failed | tsc |
|---|---|---|---|---|
| Baseline (before any file was created) | 289 | 5182 | **1** | exit 0 |
| Task 1 gate (`phase80aReportContentHtml.test.ts` only, 13 tests then) | 1 | 13 | 0 | exit 0 |
| Final (whole suite) | 290 | 5202 (5182 + 20 new) | 0 | exit 0 |

Baseline differs from the prompt's expectation (0 failed). The one failure:
`src/services/__tests__/phase79dCorrections.test.tsx > Task 3 - TemplateValidationPage: corrections > 3c. Start
correction with no reason (or a blank one) is refused on screen and calls nothing; Cancel closes the form`
(`AssertionError: expected <button type="button" …(1)></button> to be null`; the file took 47.7 s in the full run).
Run alone once: 25/25 passed. It is a full-suite timing flake of the kind 79C saw; not changed.

In the final whole-suite run the 79D file passed (no failure in any file). The new file has 20 tests: 13 in Task 1
(1 labels + 12 content/gate) and 7 in Task 3 (HTML).

## 3. Files created (nothing else)

| Path | Lines | Bytes |
|---|---|---|
| `src/services/validationReport/reportLabels.ts` | 119 | 8,571 |
| `src/services/validationReport/reportContent.ts` | 407 | 14,750 |
| `src/services/validationReport/fullResultsHtml.ts` | 424 | 17,074 |
| `src/services/__tests__/phase80aReportContentHtml.test.ts` | 446 | 21,797 |
| `docs/PHASE_80A_RESULT.md` | this file | |

All LF line ends, no BOM.

No existing file changed: `git diff --stat` after the phase is byte-identical to the baseline (compared by hash of
the saved outputs: `30 files changed, 996 insertions(+), 466 deletions(-)`). `git status --short` after vs. before
differs only by three new untracked entries: `?? docs/PHASE_80A_RESULT.md`,
`?? src/services/__tests__/phase80aReportContentHtml.test.ts`, `?? src/services/validationReport/` (the three source
files). The worktree `.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched.

## 4. `globalThis.crypto.subtle`

Present in the vitest run (environment `node`, `vite.config.ts:16`): the test logs
`[phase80a] globalThis.crypto.subtle present: true` and asserts `typeof subtle.digest === 'function'`;
`TextEncoder` is present too.

## 5. Measured numbers vs. the prompt

All from `buildValidationReportContent` on `buildDossierEvidence(versionDoc(2), [FORCE_ISO_7500_REV3_CASE_1])`,
asserted in the test file.

| Quantity | Prompt | Measured | |
|---|---|---|---|
| Lines | 1116 | 1116 | match |
| Per direction column/stored, column/reported, summary/stored, text/reported | 400, 120, 6, 32 | 400, 120, 6, 32 (T and C) | match |
| Per direction stored pass/fail | 406 / 0 | 406 / 0 (T and C) | match |
| Per direction reported pass/fail | 152 / 0 | 152 / 0 (T and C) | match |
| Per direction total | 558 | 558 | match |
| Counts stored / reported | 812 / 0, 304 / 0 | 812 / 0, 304 / 0 | match |
| passed | true | true | match |
| Direction labels | Tension, Compression | T → Tension, C → Compression (snapshot order) | match |
| notChecked | 10: per direction M_CLSN, M_B20, M_NA, M_PTNZ (rows 0-9) + summary CLSN | same; column rows printed 1..10; summary rows none | match |
| failedLines | — | [] | |
| worst | 8.928331263018902e-11, C, row 8 (0-based), M_U | value identical, C, stored row 8, printed **9**, M_U | match |
| Lines with a deviation | 32, 16 per direction | 32 | match |
| Case notes (distinct texts) | 16, each in T and C | 16, each applies to both T and C (32 places) | match |
| sourceStatement | LEGACY_WORKBOOK_STATEMENT | equal; sourceStatementTh = LEGACY_WORKBOOK_STATEMENT_TH | match |

Label wording: a one-off script (scratchpad, not in the repo) parsed lines 106-178 of the prompt and compared them
with the code: REPORT_TITLE equal, LEGACY_WORKBOOK_STATEMENT_TH equal, 69 of 69 REPORT_LABELS equal as
`bilingual(label)`, no key missing, no key extra.

## 6. The draft fixture file

`force-iso-7500-1-rev3_v2_full-results.html` (record `force-iso-7500-1-rev3_v2`, draft, correctionNo 1,
createdAt 2026-11-11T03:00:00Z, updatedAt 2026-11-11T04:15:30Z, createdBy/updatedBy `uid-admin`, no deviations, no
signature — exactly `draftRecord()` in the test file):

- Size: **419,990 bytes** (UTF-8, no BOM)
- SHA-256: **A4CA953EBAC232CD72F8504314C8B7CFC68B43D12AF3B447531E124764B0458D**
- `data-line="` rows: **1116**; not-checked rows: 10
- The same value came out of two separate vitest processes, and under `TZ=America/New_York` and `TZ=Asia/Bangkok`
  in one process (the test first proves the zone really switched: `getTimezoneOffset()` 300, then -420).
- The signed copy (`signedRecord()`): 420,179 bytes, SHA-256 605CA22D03656654D7D5A23B189DC2A2AFE43692E35FD71F0B91E3F2AF3743B9.
- The bytes were written to no path on disk; the numbers come from the test's log line.

For the planner's rebuild: the record's fixed fields are those of `draftRecord()` in
`src/services/__tests__/phase80aReportContentHtml.test.ts` (`templateName` = `FORCE_REV3_TEMPLATE.name`,
`correctionReason: null`, `snapshotJson` and `cases` straight from `buildDossierEvidence`). Any other value in any
field changes the hash.

## 7. Exported names and signatures (for 80B)

`src/services/validationReport/reportLabels.ts`
- `interface BilingualLabel { th: string; en: string }`
- `const REPORT_TITLE: BilingualLabel`
- `const LEGACY_WORKBOOK_STATEMENT_TH: string`
- `const REPORT_LABELS` (69 entries, `as const satisfies Record<string, BilingualLabel>`)
- `type ReportLabelKey = keyof typeof REPORT_LABELS`
- `function bilingual(label: BilingualLabel): string` — `${th} / ${en}`

`src/services/validationReport/reportContent.ts`
- `function buildValidationReportContent(dossier: ValidationDossier): ValidationReportContent`
- `function formatBangkok(date: Date): string` — `'YYYY-MM-DD HH:mm:ss (UTC+07:00)'`; throws on an invalid Date
- Types: `ValidationReportContent { record: ReportRecord; signature: ReportSignature | null; directions:
  ReportDirection[]; cases: ReportCase[]; snapshotJson: string }`, `ReportRecord`, `ReportSignature`
  (`signerName, signerPosition, signedDate, signedByUid, signatureImage: string | null`), `ReportDirection { id, label }`,
  `ReportCase`, `ReportLine` (`row` 1-based or null; `defectClass`, `detail`, `deviation` null when absent),
  `ReportNotChecked` (`rows` 1-based or null), `ReportCaseNote { text, appliesTo: ReportCaseNotePlace[] }`,
  `ReportCaseNotePlace { direction, kind, key, row }`, `ReportDirectionCounts { directionId, label, storedPass,
  storedFail, reportedPass, reportedFail, total }`, `ReportWorst { value, direction, row, key }`, `ReportLineKind`,
  `ReportCheck`, `ReportOutcome`, `ReportDefectClass`.

`src/services/validationReport/fullResultsHtml.ts`
- `function buildFullResultsHtml(content: ValidationReportContent): string`
- `async function sha256Hex(bytes: Uint8Array): Promise<string>` — 64 uppercase hex characters
- `interface FullResultsFile { fileName: string; bytes: Uint8Array; sha256: string; content: ValidationReportContent }`
- `async function buildFullResultsFile(dossier: ValidationDossier): Promise<FullResultsFile>` —
  `fileName = ${dossier.id}_full-results.html`

## 8. Prompt errors found, and choices the prompt did not decide

Errors / differences in the prompt:
1. Baseline: the prompt expected 0 failed; the baseline had 1 failure (section 2), a flake that passes alone.
2. No other stated fact turned out wrong. Checked: every file:line in "Verified facts" (`validationDossier.ts` :27-31,
   :34-36, :38-54, :48, :51, :52, :56-78, :68; `index.ts` :191-203, :1114-1118, :1218; `referenceCaseComparison.ts`
   :82-102, :104-116, :117-122, :123-136; `validationDossierBuild.ts` :59-61, :91; `dossierView.ts` :95-98, :134-140;
   `phase79aDossierStorage.test.ts` :414-424; `forceIso7500Rev3Case1.ts` :26; `vite.config.ts` :16), every planner
   number (section 5), and the case id `force-iso-7500-1-rev3-case-1`.

Choices made (not decided by the prompt):
1. **`tolerance` label split.** Its line holds three " / ". Read as th = `เกณฑ์ยอมรับ (สัมพัทธ์ / สัมบูรณ์)`,
   en = `Tolerance (relative / absolute)`, so `bilingual()` gives the prompt's line exactly.
2. **Extra refusals**, in the same "never guess" style, beyond the three the prompt lists: a line whose `outcome` is
   not pass/fail or whose `kind` is not column/summary/text; a `runJson` without lines/notChecked/counts; a
   `referenceCaseJson` without a tolerance; `snapshotJson` that is not an object, or whose `directions` is not a list
   of `{id, label}` texts; the case's stored `counts` or `passed` differing from its run's; an invalid Date in
   `formatBangkok`.
3. **Tolerance printed** from `referenceCaseJson` (the case's declared tolerance, D5), as `relative / absolute`
   with `String(n)` (`1e-9 / 1e-12`). `sourceNote` also from `referenceCaseJson`; counts and passed from the run
   (checked equal to the stored evidence).
4. **Directions list**: snapshot directions first (even one no line uses), then ids from lines **and notChecked
   entries** absent from the snapshot. `perDirection` lists only directions with at least one line, in that order.
5. **Directions printed** as `Label (id)` (e.g. `Compression (C)`), an id printed once; the id alone when label = id.
6. **Watermark text** = `draftBanner` (so the draft holds it twice: watermark and banner). The watermark is a
   fixed-position `div` with `aria-hidden`, styled in the inline `<style>`.
7. **Line-cell values are labels** (kind, check, outcome, defect class), so they are printed bilingual, per R42.
8. **Failed lines table** adds a `direction` column (it spans both directions); its rows carry no `data-line`, so
   the 1116 count holds for a failing record too (tested).
9. **Case heading** = `กรณีอ้างอิง / Reference case: <caseId>`, then the case title (English, as stored) in a
   paragraph. There is no "case id" label; `referenceCase` was the nearest.
10. **Record deviations** printed as a list: text (English), then `ใช้กับ / Applies to: <appliesTo>` or `wholeRecord`.
    The deviation `id` is not printed.
11. **Not printed in the HTML** (present in the content for 80B): `signedByUid` (no label exists for it), and the
    label `whereEvidence` (it says every line is held in the application — that is the PDF's sentence; this file
    itself holds every line).
12. **Rows with no row** (summary/text lines, a summary not-checked entry) print `-`, as in `data-line`.
13. **Escape** also writes a CR as `&#13;`, so a stored text holding `\r\n` cannot put a CR into the file
    ("line endings '\n' only"). Nothing in the fixture holds one.
14. **Print stylesheet**: `@page A4`, and `details::details-content { content-visibility: visible }` under
    `@media print` so closed `<details>` print open where the browser supports that selector (Chrome 131+); elsewhere
    the reader opens them before printing.
15. A `<meta name="viewport">` is included; the `<title>` is `bilingual(REPORT_TITLE)` only.
16. The test file imports `LEGACY_WORKBOOK_STATEMENT` and `buildDossierEvidence` from `validationDossierBuild` (as the
    prompt's 1d implies); the source files import only `LEGACY_WORKBOOK_STATEMENT` from it.

## 9. Open items for 80B

1. Download exactly `buildFullResultsFile(dossier).bytes` (no re-encoding, no BOM, no line-end conversion) under
   `fileName`; print `sha256` in the PDF and show it on screen.
2. The PDF should use `whereEvidence` (not used here) and `bilingual()` / `REPORT_LABELS` / `formatBangkok` from
   these files, drawing from the same `ValidationReportContent`.
3. Decide whether the PDF prints `signedByUid` (no label exists yet; one would need owner wording).
4. A hand check that the file opens offline in Chrome/Edge with Thai text, the `<details>` sections and printing
   (no screen check was possible in 80A).
5. The 79D 3c timing flake (section 2) remains; unrelated to this phase.
