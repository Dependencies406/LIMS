# Phase 80B — RESULT: Verification Report PDF, the two download buttons, the fingerprint on screen

Claude Code (Claude Opus 5.5), 2026-11-12, on the owner's PC. Prompt: `docs/PHASE_80B_PROMPT_REPORT_PDF_DOWNLOADS.md`.
Nothing committed, nothing deployed, no Firestore access. No existing test changed. One 80A file
(`fullResultsHtml.ts`, table CSS only) was edited AFTER the phase, by owner ruling — see §8; it changes every SHA-256.

## 1. Pre-work

| Check | Result |
|---|---|
| Working folder | `C:\Users\seela\Desktop\LIMS-New` |
| Branch / HEAD | `feature/trace-ui` / `4cf4cb4` (as expected) |
| Worktrees | `C:/Users/seela/Desktop/LIMS-New` 4cf4cb4 [feature/trace-ui]; `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` 0a77e73 [claude/phase-75-email-code-login-5aad3b] — not touched |
| node processes | PID 4420 `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`; PID 34908 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` (port 5173) |
| Folder the dev server serves | `C:\Users\seela\Desktop\LIMS-New`: `GET http://localhost:5173/src/pages/TemplateValidationPage.tsx` = HTTP 200 with the transformed page; that file does not exist in `LIMS-New-Backup` nor in `Backup-API-Gdrive-Key` nor in the phase-75 worktree. Nothing runs from `LIMS-New-Backup`. |
| `git status --short` entries | **110** (prompt: 109). The extra entry is most likely the prompt file itself, `?? docs/PHASE_80B_PROMPT_REPORT_PDF_DOWNLOADS.md`, written after the planner's count (status file: "git status 109 entries" at INTERROGATE) — likely, not proven. |
| `git diff --stat` last line | ` 30 files changed, 996 insertions(+), 466 deletions(-)` (as expected) |

## 2. Test counts and tsc

| Run | Files | Tests | Failed | tsc |
|---|---|---|---|---|
| Baseline, before any file was created | 290 | 5202 | 0 | exit 0 |
| Task 1 gate (`phase80bVerificationReportPdf.test.ts` + `phase80bVerificationReportPdfReal.test.ts`) | 2 | 15 | 0 | exit 0 |
| Task 3 file alone (`phase80bReportDownloads.test.tsx`) | 1 | 9 | 0 | — |
| First full run after Task 3 | 293 | 5226 | **3** (all in the new `phase80bReportDownloads.test.tsx`) | exit 0 |
| Final full run (after the test fix below) | **293** | **5226** | **0** | **exit 0** |

The first full run: every existing test passed; 3 tests of the NEW page test failed — `c. the PDF button…`
(`expected [] to have a length of 1`), `c. a PDF that cannot be made…` (`expected true to be false`, the button still
disabled) and `d. an unsaved deviation…` (`expected [ Blob ] to have a length of 0`). The page still showed
"Working…": under the full suite's load, the PDF flow (dynamic import, rebuilding the 420 kB file and its SHA-256)
took longer than `waitFor`'s 1 s default. The `d` failure followed from it: the download of the timed-out test
finished during the next test and was captured there. Fix, in the test file only: those waits (fingerprint shown,
download done, button enabled again, toast, alert) take `{ timeout: 20000 }`. The file alone then passed 9 / 9, and
the final full run passed 0 failed. The page code was not changed for it. (The known `phase79dCorrections.test.tsx`
3c flake did not appear in any of the three full runs.)

New `it(`: 12 + 3 + 9 = 24. No `.only` / `.skip` in the three new files.
The gate was run (and passed) before Task 2 was started. After it, one change was made to the PDF builder
(line-height factor 1.3, §5) and both gate files were run again: 15 / 15 passed.

## 3. Files

Created (all LF, no CR):

| File | Lines | Bytes |
|---|---|---|
| `src/services/validationReport/pdfLabels.ts` | 25 | 1,492 |
| `src/services/validationReport/verificationReportPdf.ts` | 678 | 24,448 |
| `src/services/__tests__/phase80bVerificationReportPdf.test.ts` | 520 | 22,497 |
| `src/services/__tests__/phase80bVerificationReportPdfReal.test.ts` | 193 | 8,725 |
| `src/services/__tests__/phase80bReportDownloads.test.tsx` | 370 | 16,560 |
| `docs/PHASE_80B_RESULT.md` | this file | |

Changed:

| File | Before | After |
|---|---|---|
| `src/pages/TemplateValidationPage.tsx` | 1206 lines, 52,978 bytes | 1347 lines, 59,244 bytes |

The page is untracked, so `git diff` shows nothing for it. The "before" copy was rebuilt by removing exactly the 80B
insertions (it is 1206 lines and every prompt anchor holds in it: `Loaded` :58, `BUTTON` :68, `dossierVersion` :182,
`deviationsChanged` :199, `reasonChanged` :200, `{dossier && (` :569, the correction-reason child :576,
`function DossierSection` :628). The change is **insertions only (141 lines, 0 removed or changed)**; the full diff is
in Appendix A. `DossierSection`'s props, `load()`, every service and every other component are unchanged.

Files newer than the prompt in `src/` and `docs/`: only the six files above (`find src docs -newer <prompt>`, before
this RESULT was written).

`git status --short`: 110 before, 114 after (+3 test files, +this RESULT; the two new source files are inside the
already untracked folder `src/services/validationReport/`). `git diff --stat` before and after:
` 30 files changed, 996 insertions(+), 466 deletions(-)` (unchanged: every file of this phase is untracked).

## 4. crypto.subtle under jsdom

**Present.** The first test of `phase80bReportDownloads.test.tsx` logs
`[phase80b] globalThis.crypto.subtle present under jsdom: true` (vitest 3.2.7, jsdom 29.0.1). The file reads this
before anything else and would install `node:crypto`'s `webcrypto` on `globalThis` for that file only if it were
missing; it was not, so nothing was installed. Production code has no polyfill.

Note for the hand check: browsers give `crypto.subtle` only in a secure context (https, or `http://localhost`). Opened
over plain http on a LAN address (for example `http://192.168.x.x:5173`), the page shows
"The fingerprint cannot be computed: SHA-256: globalThis.crypto.subtle is not available." and both buttons stay
disabled. Hosting (https) and `localhost` are fine.

## 5. The PDF as built

A4 portrait, mm, jsPDF 4.2.1 + jspdf-autotable 5.0.8, every text and every table cell in the font returned by
`registerThaiFont` (Sarabun; `helvetica` only if the font cannot be loaded). Margins 14 mm; content width 182 mm.

**Every page:** header = logo (when present, at most 36 x 16 mm, aspect kept), company name (bold 11 pt), address
(8 pt, grey), a rule under them; the header is measured once, and content starts 5 mm under it on every page.
Footer = a rule at 285 mm and `pdfPageLabel(n, total)` centred at 290 mm. On a draft only: the watermark
`ร่าง — ยังไม่ได้ลงนาม / DRAFT — Not signed`, bold, 45°, centred on the page, grey at 18 % opacity (a PDF
transparency state `/ca 0.18`; it is drawn last, over the content, and the text under it stays readable). Header,
footer and watermark are drawn in one pass over all pages after the content, so the total is known.

**Section order:**
1. Title `bilingual(REPORT_TITLE)`, bold 14 pt, centred.
2. Record: label/value table — Record id, Template, Template id, Version, Correction no., Supersedes (only when not
   null), Reason for correction (only when correction no. >= 2; `bilingual(none)` when null), Status, Created,
   Last updated. No createdBy / updatedBy (R51).
3. One-row table `Full-results file` -> the file name; the label `SHA-256 of the full-results file`, then the SHA-256
   as ONE `text()` call, bold, 11 pt (shrunk in 0.5 pt steps only if it would not fit 182 mm; with Sarabun Bold the
   fixture values measure 144.6 and 144.4 mm, so it stays 11 pt); then the `checkWithGetFileHash` sentence, `bilingual()`.
4. One-row table `PDF generated` -> `formatBangkok(generatedAt)`.
5. Per case: heading `กรณีอ้างอิง / Reference case: <caseId>`; the case title; table Source / Source note /
   Tolerance (`String(relative) / String(absolute)`) / Result; **counts table** (below); "Largest relative difference"
   table (direction, row or '-', key, `String(value)`) or `bilingual(none)`; "Failed lines" table (direction, kind,
   row, key, check, expected, actual, note) or `bilingual(none)`; "Not checked" table (direction, kind, key, rows
   joined ', ' or '-'); "What this case shows": the stored English, then the Thai when not null (R43); "Where LIMS
   deliberately differs from the source": one table, each note numbered `1. <text>` (English as stored) in a cell
   spanning its rows, with one row per "applies to" place (direction, kind, key, row).
6. "Deviations": table (text, applies to or "Whole record") or `bilingual(none)`.
7. The `whereEvidence` sentence.
8. "Signature": signed -> the image (format from the data-URL prefix: PNG or JPEG; at most 70 x 25 mm, aspect kept)
   or the `signatureNotShown` sentence, then a table Signed by / Position / Date signed. Draft -> `bilingual(notSigned)`.

Direction names: `Label (id)`, the id alone when label = id (80A's rule, written again, not exported).
Values in the failed table: numbers `String()`, texts verbatim, null `bilingual(noValue)`; note = the line's case note
(if any) and `<defect class>: <detail>`, as the HTML's note cell.

**Per-direction counts layout:** one table per case, two header rows:
`ทิศทาง / Direction` (2 rows high) | `ค่าที่เก็บ … / Stored values (within tolerance)` over `ผ่าน / Pass`,
`ไม่ผ่าน / Fail` | `ข้อความที่พิมพ์ … / Printed text (character for character)` over Pass, Fail | `รวม / Total`
(2 rows high). One body row per direction (all five numbers: stored pass, stored fail, reported pass, reported fail,
total), then a `รวม / Total` row with the case's counts and its number of lines. Draft fixture:
`Tension (T) 406 0 152 0 558`, `Compression (C) 406 0 152 0 558`, `Total 812 0 304 0 1116`.

**autoTable body rows (asserted, test 1c.e):**

    record (8 + 1 if supersedes + 1 if correction no. >= 2) + 1 (file name) + 1 (PDF generated)
    + per case: 4 (source, note, tolerance, result) + (directions + 1) + (1 if worst) + failed lines
                + not-checked entries + every case-note place
    + record deviations + 3 if signed

Draft fixture: 8 + 1 + 1 + (4 + 3 + 1 + 0 + 10 + 32) + 0 + 0 = **60**; signed: **63**; the correction test
(supersedes + reason): **62**. Far below 1116.

**Real PDFs (test 1d, real jsPDF, real Sarabun from `public/fonts/`), final build:**

| PDF | Bytes | Pages |
|---|---|---|
| Draft (80A `draftRecord()`) | 156,869 | 3 |
| Signed (80A `signedRecord()`) | 159,358 | 4 |
| Correction draft with a 400-character Thai reason and deviation without spaces | 166,487 | 4 |

All start with `%PDF-` and embed Sarabun. The PDFs were also rendered to images (pdftoppm, outside the repo) and
looked at: Thai shaped correctly (vowels and tone marks on their consonants), header on every page, watermark light,
footer `หน้า n / N · Page n of N`. Glyph check: Sarabun Regular and Bold both contain U+2014 (—) and U+00B7 (·), the
two non-Thai, non-ASCII characters printed.

**Long Thai text without spaces:** jsPDF's own `splitTextToSize` breaks only at spaces and then by single
characters, which could put a Thai vowel or tone mark at the start of a line. So every paragraph and every table cell
is wrapped by `wrapPdfText` (exported for the test) before it is drawn: it breaks at spaces first; a word wider than
the line is broken between character clusters — a following vowel or mark (U+0E30–U+0E3A, U+0E45–U+0E4E) is never
the first character of a line, and a leading vowel (U+0E40–U+0E44) never the last. Table cells are wrapped to their
column width minus padding and 0.8 mm, so autoTable never breaks them again. Measured with the real font at 9 pt in
100 mm: a 316-character Thai text without spaces gives 5 lines of 98.56 / 98.54 / 98.82 / 99.34 / 77.09 mm; the lines
joined give the text back exactly. The limit: with no dictionary (and `Intl.Segmenter` not allowed), a break can fall
inside a Thai word (for example `…ผ่านกา` | `รสอบเทียบ…`); it is never inside a character cluster. The line-height
factor is set to 1.3 (jsPDF default 1.15) because stacked Thai marks crowded the line above in wrapped cells.

## 6. Prompt errors found, and choices this prompt did not decide

Prompt errors (none changed a result):
1. `git status` count: 110 entries, not 109 (§1; most likely the prompt file itself).
2. `UsageLogHistoryPage.tsx`: the dynamic import is :85 (prompt :84, the `try {`); the `a.download` download is :72-78
   (prompt :71-77).
3. `reportContent.ts` "(:148)" for the PNG/JPEG rule: the pattern is :147 and it is applied at :401; :148 is
   `BANGKOK_OFFSET_MS`.
4. "Unverified: whether crypto.subtle exists under jsdom": it does (§4).
No other stated fact or anchor was found wrong; all other anchors listed in "Verified facts" were read and hold
(fixtures :28-38, :43-62, :68-81, :84-88, :176, :385; `REPORT_LABELS` lock :96; `fullResultsHtml.ts` :144-147, :400,
:419-424; `thaiPdfFontService.ts` :96-111; `getCompanyInfo` :43; `equipmentExportService.ts` :54-66, :116-195,
:222-227, :343; jsPDF mock :28-57; 79B :81-108, spies :426-432; `vite.config.ts:16`; `App.tsx:41-42`; page anchors §3).

Choices:
1. The four R55 labels are one exported object `PDF_LABELS` (keys as the prompt names them), plus `pdfPageLabel`.
2. Extra export `wrapPdfText` from `verificationReportPdf.ts` (for the real-font wrap test, §5).
3. The SHA-256 is printed as its own line under its label, not in a table cell, so it is one `text()` call on one line.
4. "Supersedes" is omitted when null (as the prompt says), although the HTML prints "None" there.
5. The case notes are one table (note text spanning its "applies to" rows), not 16 small tables.
6. Watermark drawn over the content with 18 % opacity (a light grey drawn over text would hide it); fallback without
   transparency support is a very light grey (215).
7. The logo format is taken from its data-URL prefix (JPEG, else PNG); a logo jsPDF cannot read is left out (the
   original code did the same with a try/catch). `loadVerificationReportCompany` lets an error of `getCompanyInfo`
   (a failed Firestore read) through, so the PDF button shows a toast instead of printing a report with no header;
   `getCompanyInfo` returning null gives an empty name and address (nothing printed).
8. On the page, the PDF button uses the page's `working` flag while it builds (all action buttons wait); no success
   toast (the browser shows the download). The mismatch guard's toast names both values and says nothing was downloaded.
9. The fingerprint is held with the `dossierVersion` it was computed for; a value for another key counts as
   "computing", and a late result is dropped (cleanup flag in the effect).
10. Blob types: `text/html` and `application/pdf`; the URL is revoked right after `a.click()` (the app's existing pattern).
11. Test 1c's fake jsPDF measures every string as almost no width, so no text is wrapped and every stored text can be
    found whole; the wrapping itself is tested with the real font (1d). The fake `autoTable` advances 6 mm per row,
    which gives 3 pages for the draft (every page checked for header, footer and watermark).
12. The real-PDF test writes the PDFs to a folder only when the environment variable `PHASE80B_PDF_OUT` is set (used
    once for the visual check above); otherwise it writes nothing.

## 7. For the owner's hand check

- Not checked in a browser by Claude Code: the app's login needs the owner's email code. The dev server on :5173
  serves this folder, so the page can be checked there (`http://localhost:5173`, not a LAN address — §4) or after a
  hosting deploy. Done-when a-d of the prompt.
- The live signed `force-iso-7500-1-rev3_v2` was not read: its SHA-256 will differ from the fixture values (different
  ids, dates and signature); what must hold is screen = PDF = `Get-FileHash` of the downloaded HTML.
- In the PDF: the logo (the fixture has none; the live Company settings logo is fetched from its `logoUrl` — if that
  download fails the header simply has no logo), the real signature image size, and the Thai company name/address.
- Not tested: the mismatch guard (it needs the record to give a different SHA-256 on the second build, which the
  stored record cannot do).

## 8. After the phase: the full-results table CSS (owner ruling, 2026-11-12)

**Problem (owner's screenshot).** In the downloaded HTML, the "every line" table squeezed its short columns (Kind,
Row, Key, Check, Outcome) to about one letter, so words broke letter by letter. Cause: `fullResultsHtml.ts:93`
`th, td { … overflow-wrap: anywhere; }` — `anywhere` lowers each cell's minimum width to one character, so the
browser's automatic table layout gave nearly all the width to Expected / Application / Note. Reproduced by rendering
the fixture's file in headless Edge.

**Tried and rejected** (scratch copies only): `break-word` everywhere — words whole, but the table became wider than
the 190 mm page; `break-word` for labels + `anywhere` only in the value cells — fits, but long numbers split
mid-value (`…36968` / `948`), which can be misread.

**Ruling.** The owner asked for the fix although the 80B prompt forbade editing 80A files ("แก้เลย", after being told
that every record's HTML bytes and SHA-256 would change).

**Change** — `src/services/validationReport/fullResultsHtml.ts` (untracked; 424 -> 445 lines, insertions only, in
`STYLE` after `'table.lines { font-size: 8.5pt; }'`; the global `th, td` rule is unchanged, so key/value tables still
break long ids anywhere):
- `table.lines { table-layout: fixed; }` and `table.lines th, table.lines td { overflow-wrap: break-word; }`;
- fixed widths on the header row of the every-line table (`table.lines:not(.failed)`): Kind 11 %, Row 5 %, Key 10 %,
  Check 11 %, Expected 21 %, Application 21 %, Outcome 8 %, Note 13 %;
- and of the failed-lines table (`table.lines.failed`, Direction first): 8, 9, 5, 8, 10, 21, 21, 8, 10 %.

Checked by rendering both tables in headless Edge (the failed table drawn from the fixture's Tension rows, since the
fixture has no failed line): every label whole, every value on one line (the longest is 21 characters,
`0.0045841147522438465`), the Note text wraps inside its column, the table fits the page. The first failed-table widths
tried (9/10/5/9/10/19/19/7/12) split "Outcome" and the longest numbers; they were rebalanced to the values above.

**Consequences.**
- The fixture fingerprints change: draft `A4CA953E…0458D` (419,990 B) -> **`2496A4E8FE7380AFDA7C6A3482D659121BAE9FE00A951FC8DB94615E0F7BDEC3`
  (421,252 B)**; signed `605CA22D…43B9` -> **`7E6AA46CEF234A7DAF6D7E5EB87830C83CFC36EBA76B3DF3CF47B80B24F8F7A0`**.
  The old values remain in `docs/completed/PHASE_80A_RESULT.md`, `docs/PHASE_80A_STATUS.md` and the 80B prompt
  (not edited).
- Updated in this phase's own tests (constants, the byte count and three test titles; same lengths, so the file
  sizes in §3 hold): `phase80bVerificationReportPdf.test.ts`, `phase80bReportDownloads.test.tsx`. The 80A test does
  not pin a hash and was not changed.
- The fingerprint is computed on each page load, never stored, so no Firestore data changes. An HTML or PDF
  downloaded before this change no longer matches what the page shows after it.
- The PDF is not affected in layout (it does not print the line tables); it prints the new SHA-256.

**Runs after the change:** 80A + 80B test files 4 / 44 passed; full suite **293 files / 5226 tests / 0 failed**;
tsc exit 0. `git status --short`: 114 (unchanged — the edited file is untracked).

## Appendix A — `src/pages/TemplateValidationPage.tsx`, before -> after (unified diff)

```diff
--- a/src/pages/TemplateValidationPage.tsx (before Phase 80B, rebuilt)
+++ b/src/pages/TemplateValidationPage.tsx
@@ -15,6 +15,8 @@
  * the updatedAt of the dossier on screen, so a draft changed meanwhile is refused.
  * Phase 79D (R35-R39): the page shows the latest version's record with the highest correctionNo; its newest signed
  * record is corrected with a written reason (copied deviations, reason editable on the draft); Run again / Delete warn first.
+ * Phase 80B (R46, R49, R52, R53): the SHA-256 of the stored record's full-results file on screen, and the downloads of
+ * that file and of the Verification Report PDF (verificationReportPdf.ts, loaded on click), made from the stored record only.
  *
  * Firestore only through recorderTemplateService and validationDossierService.
  * The stored evidence is read through dossierView.ts, which refuses anything
@@ -34,6 +36,7 @@
   signatureDataRoom,
 } from '../services/validationDossierBuild';
 import { readDossierView, refName, traceFor, type DossierCaseView, type DossierDirectionView } from '../services/dossierView';
+import { buildFullResultsFile, type FullResultsFile } from '../services/validationReport/fullResultsHtml';
 import type { ComparisonLine } from '../services/referenceCaseComparison';
 import { DossierTraceViewer, type DossierTraceViewerProps } from '../modules/validation/components/DossierTraceViewer';
 import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
@@ -80,6 +83,23 @@
 /** The record page's words for a blank Position (RecordEntryPage.tsx positionGateReason). */
 const POSITION_BLANK = 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.';
 
+/** 80B: the full-results file of the record shown, and so its SHA-256 (R49). */
+type Fingerprint = { state: 'computing' } | { state: 'ready'; file: FullResultsFile } | { state: 'error'; message: string };
+
+/** 80B (R53). */
+const DOWNLOADS_BLOCKED_BY_CHANGES =
+  'Save or discard the changes on this page first: the files are made from the stored validation record.';
+
+/** 80B: hands `bytes` to the browser as a download named `fileName`, exactly as given (R46: nothing is stored). */
+function saveDownload(bytes: Uint8Array, fileName: string, type: string): void {
+  const url = URL.createObjectURL(new Blob([bytes], { type }));
+  const a = document.createElement('a');
+  a.href = url;
+  a.download = fileName;
+  a.click();
+  URL.revokeObjectURL(url);
+}
+
 /** D1, D2, ...: one more than the highest number in use. */
 function nextDeviationId(deviations: DossierDeviation[]): string {
   const numbers = deviations
@@ -199,6 +219,32 @@
   const deviationsChanged = editedDeviations !== null || deviationForm !== null;
   const reasonChanged = reasonEdit !== null;
 
+  // 80B Task 2a: the fingerprint of the STORED record shown (never the unsaved edits), computed
+  // again whenever that record is loaded or reloaded. A result for a record no longer shown is dropped.
+  const [fingerprint, setFingerprint] = useState<{ key: string; value: Fingerprint } | null>(null);
+  useEffect(() => {
+    if (!dossier) return;
+    let current = true;
+    const key = dossierVersion;
+    setFingerprint({ key, value: { state: 'computing' } });
+    buildFullResultsFile(dossier).then(
+      (file) => {
+        if (current) setFingerprint({ key, value: { state: 'ready', file } });
+      },
+      (e: unknown) => {
+        if (current) setFingerprint({ key, value: { state: 'error', message: e instanceof Error ? e.message : String(e) } });
+      },
+    );
+    return () => {
+      current = false;
+    };
+    // eslint-disable-next-line react-hooks/exhaustive-deps
+  }, [dossierVersion]);
+  const shownFingerprint: Fingerprint =
+    fingerprint && fingerprint.key === dossierVersion ? fingerprint.value : { state: 'computing' };
+  // R53: the files are made from the stored record only.
+  const downloadsBlockedByChanges = deviationsChanged || reasonChanged;
+
   // 79C Task 3b: who signs, and the room their signature has (signatureDataRoom, as signDossier measures).
   const uid = currentUser?.uid ?? '';
   const signerName = uid ? userName(uid).trim() : '';
@@ -420,6 +466,46 @@
     }
   };
 
+  // -- 80B Task 2c/2d: the two downloads (R46: download only, nothing stored) --------------
+
+  const downloadsDisabled = working || shownFingerprint.state !== 'ready' || downloadsBlockedByChanges;
+
+  /** 2c: exactly the bytes the fingerprint was computed from, under the file's own name (R49). */
+  const downloadFullResults = () => {
+    if (downloadsDisabled || shownFingerprint.state !== 'ready') return;
+    saveDownload(shownFingerprint.file.bytes, shownFingerprint.file.fileName, 'text/html');
+  };
+
+  /** 2d: the PDF, built from the stored record again and printed with the SHA-256 shown on screen. */
+  const downloadVerificationReport = async () => {
+    if (!dossier || downloadsDisabled || shownFingerprint.state !== 'ready') return;
+    const shownSha256 = shownFingerprint.file.sha256;
+    setWorking(true);
+    try {
+      const report = await import('../services/validationReport/verificationReportPdf');
+      const file = await buildFullResultsFile(dossier);
+      if (file.sha256 !== shownSha256) {
+        showError(
+          `The SHA-256 of "${dossier.id}" computed again (${file.sha256}) differs from the one on screen ` +
+            `(${shownSha256}). Nothing was downloaded. Reload the page and try again.`,
+        );
+        return;
+      }
+      const company = await report.loadVerificationReportCompany();
+      const bytes = await report.buildVerificationReportPdf({
+        content: file.content,
+        fullResults: { fileName: file.fileName, sha256: file.sha256 },
+        company,
+        generatedAt: new Date(),
+      });
+      saveDownload(bytes, report.verificationReportFileName(dossier.id), 'application/pdf');
+    } catch (e: any) {
+      showError(`The Verification Report could not be made: ${e?.message || String(e)}`);
+    } finally {
+      setWorking(false);
+    }
+  };
+
   const openTrace = (direction: DossierDirectionView, line: ComparisonLine) => {
     try {
       const node = traceFor(direction, line);
@@ -573,6 +659,13 @@
                 onOpenTrace={openTrace}
                 userName={userName}
               >
+                <ReportDownloadsSection
+                  fingerprint={shownFingerprint}
+                  disabled={downloadsDisabled}
+                  blockedByChanges={downloadsBlockedByChanges}
+                  onDownloadPdf={downloadVerificationReport}
+                  onDownloadHtml={downloadFullResults}
+                />
                 {dossier.status === 'draft' && dossier.correctionNo >= 2 && (
                   <CorrectionReasonSection
                     stored={dossier.correctionReason ?? ''}
@@ -682,6 +775,54 @@
     </section>
   );
 }
+
+/**
+ * 80B Task 2b: the record's fingerprint (the SHA-256 of its full-results file, R49) and the two
+ * downloads (R52). Disabled while the page holds unsaved changes (R53), with the reason.
+ */
+function ReportDownloadsSection({
+  fingerprint,
+  disabled,
+  blockedByChanges,
+  onDownloadPdf,
+  onDownloadHtml,
+}: {
+  fingerprint: Fingerprint;
+  disabled: boolean;
+  blockedByChanges: boolean;
+  onDownloadPdf: () => void;
+  onDownloadHtml: () => void;
+}) {
+  return (
+    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Verification Report">
+      {fingerprint.state === 'error' ? (
+        <p role="alert" className="font-medium text-red-700">
+          The fingerprint cannot be computed: {fingerprint.message}
+        </p>
+      ) : (
+        <p className="text-gray-700">
+          SHA-256 of the full-results file:{' '}
+          {fingerprint.state === 'ready' ? (
+            <span data-testid="report-fingerprint" className="font-mono break-all select-all text-gray-900">
+              {fingerprint.file.sha256}
+            </span>
+          ) : (
+            <span className="text-gray-500">computing…</span>
+          )}
+        </p>
+      )}
+      <div className="flex flex-wrap items-center gap-2">
+        <button type="button" onClick={onDownloadPdf} disabled={disabled} className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}>
+          Download Verification Report (PDF)
+        </button>
+        <button type="button" onClick={onDownloadHtml} disabled={disabled} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
+          Download full results (HTML)
+        </button>
+      </div>
+      {blockedByChanges && <p className="text-amber-700">{DOWNLOADS_BLOCKED_BY_CHANGES}</p>}
+    </section>
+  );
+}
 
 /** 79D Task 3c: the reason for a correction of a signed record, written before it starts (R37). */
 function CorrectionForm({
```
