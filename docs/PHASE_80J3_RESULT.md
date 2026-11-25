# Phase 80J3 — RESULT: old report downloads removed from the Template Validation Record page

Date: 2026-11-25. Branch `feature/trace-ui`, HEAD 4cf4cb4. Nothing committed, pushed or deployed.
Files changed: `src/pages/TemplateValidationPage.tsx`, `src/services/__tests__/phase80bReportDownloads.test.tsx`,
`src/services/__tests__/phase80dPlatformValidationField.test.tsx`, plus this file. Nothing deleted.

**Summary.** Gate passed. Page now 1362 lines with no download code. Final suite: 324 files / 5902 tests, **1 failed**:
`src/pages/__tests__/phase80i3cCorrection.test.tsx` "a: with approve: …", which is **NOT on the known-flaky list**.
It passes alone (15/15) and does not import the edited page (see §6, §8). tsc 0, build 0, all four dist checks pass.

## 1. Pre-work

```
> git branch
+ claude/phase-75-email-code-login-5aad3b
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142
> git rev-parse --short HEAD
4cf4cb4
> git worktree list
C:/Users/seela/Desktop/LIMS-New                                                     4cf4cb4 [feature/trace-ui]
C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 [claude/phase-75-email-code-login-5aad3b]
> git status --short | Measure-Object -Line
231
> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List
(no output: no node.exe process)
> netstat -ano | Select-String ":5173"
(no output)
```

No dev server ran, so nothing ran from `LIMS-New-Backup` or from anywhere else. The worktree
`.claude/worktrees/phase-75-email-code-login-5aad3b` was not touched. After all work: 231 status lines (the
edited files were already untracked; this RESULT adds one line).

## 2. Baseline (before any edit)

- `npx vitest run --reporter=dot`: **Test Files 324 passed (324); Tests 5907 passed (5907)**, exit 0 (546.8 s).
- `npx tsc --noEmit`: exit 0.

No failures, so no alone-runs were needed.

## 3. Task 1 — gate (passed)

1a:
```
src/pages/TemplateValidationPage.tsx md5=95e8eba22f3e8b05812832ba13029b1f lines=1501 CR=0
src/services/__tests__/phase80bReportDownloads.test.tsx md5=a96cc5aea15e943d403a754ebe916d12 lines=370 CR=0
src/services/__tests__/phase80dPlatformValidationField.test.tsx md5=aaf044d4f533f001aead6b30c6475520 lines=706 CR=0
```
1b (first/last lines of each range):
```
  18:  * Phase 80B (R46, R49, R52, R53): the SHA-256 of the stored record's full-results file on screen, and the downloads of
  19:  * that file and of the Verification Report PDF (verificationReportPdf.ts, loaded on click), made from the stored record only.
  41: import { buildFullResultsFile, type FullResultsFile } from '../services/validationReport/fullResultsHtml';
  96: /** 80B: the full-results file of the record shown, and so its SHA-256 (R49). */
  97: type Fingerprint = { state: 'computing' } | { state: 'ready'; file: FullResultsFile } | { state: 'error'; message: string };
  99: /** 80B (R53). */
 101:   'Save or discard the changes on this page first: the files are made from the stored validation record.';
 103: /** 80B: hands `bytes` to the browser as a download named `fileName`, exactly as given (R46: nothing is stored). */
 111: }
 112: (blank)
 234:   // 80D (R64): the STORED value decides signing; an unsaved edit blocks Sign and the downloads.
 238:   // 80B Task 2a: the fingerprint of the STORED record shown (never the unsaved edits), computed
 241:   useEffect(() => {
 258:   }, [dossierVersion]);
 259:   const shownFingerprint: Fingerprint =
 260:     fingerprint && fingerprint.key === dossierVersion ? fingerprint.value : { state: 'computing' };
 262:   const downloadsBlockedByChanges = deviationsChanged || reasonChanged || platformReportChanged;
 263: (blank)
 512:   // -- 80B Task 2c/2d: the two downloads (R46: download only, nothing stored) --------------
 528:       const report = await import('../services/validationReport/verificationReportPdf');
 550:   };
 551: (blank)
 705:                 <ReportDownloadsSection
 711:                 />
 848: /**
 849:  * 80B Task 2b: the record's fingerprint (the SHA-256 of its full-results file, R49) and the two
 894: }
 895: (blank)
```
1c, `validationReport/` in non-test files under `src/`:
```
src\pages\TemplateValidationPage.tsx:41:import { buildFullResultsFile, type FullResultsFile } from '../services/validationReport/fullResultsHtml';
src\pages\TemplateValidationPage.tsx:528:      const report = await import('../services/validationReport/verificationReportPdf');
```
An extra check (not asked), for `validationReport['"]|reportLabels|fullResultsHtml|verificationReportPdf` outside
`__tests__`: besides the page's :19/:41/:528, the only hits are files inside `src/services/validationReport/` importing
each other.

1d, `Full comparison results` in `src/`: only `src\services\validationReport\reportLabels.ts:28` (inside the excluded folder), so none.

## 4. Task 2 — TemplateValidationPage.tsx

Method: the original was copied to the scratchpad before the edit. The ranges were removed bottom-up on a copy
(`sed` line deletes 848-895, 705-711, 512-551, 238-263; the :234 replacement; 96-112; 41; then :18-19 replaced). The
result was checked, then copied into `src/` after the baseline finished. The original's md5 was confirmed unchanged
just before that copy.

Afterwards: **1362 lines, 0 CR**, md5 9363c3438af07c9b38ab7609f8802c23. 3 lines added, 142 removed.

Search output:
```
--- identifiers (Fingerprint|fingerprint|buildFullResultsFile|FullResultsFile|saveDownload|DOWNLOADS_BLOCKED|
    downloadsBlockedByChanges|downloadsDisabled|downloadFullResults|downloadVerificationReport|ReportDownloadsSection|validationReport/)
19: * removed them: the app no longer makes a report of an old validation record (src/services/validationReport/ is unused).
--- texts ("Download Verification Report (PDF)", "Download full results (HTML)", "SHA-256 of the full-results file")
(no output) texts grep exit 1
```

Diff against the copy made before the edit:
```diff
--- a/src/pages/TemplateValidationPage.tsx
+++ b/src/pages/TemplateValidationPage.tsx
@@ -15,8 +15,8 @@
  * the updatedAt of the dossier on screen, so a draft changed meanwhile is refused.
  * Phase 79D (R35-R39): the page shows the latest version's record with the highest correctionNo; its newest signed
  * record is corrected with a written reason (copied deviations, reason editable on the draft); Run again / Delete warn first.
- * Phase 80B (R46, R49, R52, R53): the SHA-256 of the stored record's full-results file on screen, and the downloads of
- * that file and of the Verification Report PDF (verificationReportPdf.ts, loaded on click), made from the stored record only.
+ * Phase 80B (R46, R49, R52, R53) showed the SHA-256 of a full-results file and two report downloads; Phase 80J3 (V121)
+ * removed them: the app no longer makes a report of an old validation record (src/services/validationReport/ is unused).
  * Phase 80D (R64, R69-R72): the Platform Validation Report the record relies on - written and saved on the draft (any
  * correctionNo), required before signing, shown in the header of every record; frozen once signed.
  *
@@ -38,7 +38,6 @@
   signatureDataRoom,
 } from '../services/validationDossierBuild';
 import { readDossierView, refName, traceFor, type DossierCaseView, type DossierDirectionView } from '../services/dossierView';
-import { buildFullResultsFile, type FullResultsFile } from '../services/validationReport/fullResultsHtml';
 import type { ComparisonLine } from '../services/referenceCaseComparison';
 import { DossierTraceViewer, type DossierTraceViewerProps } from '../modules/validation/components/DossierTraceViewer';
 import { RecordSignOffModal } from '../modules/recorder/components/RecordSignOffModal';
@@ -93,23 +92,6 @@
   "The file name of the Platform Validation Report (in docs/validation-reports) for the app release this record's cases " +
   'were run on, e.g. platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';
 
-/** 80B: the full-results file of the record shown, and so its SHA-256 (R49). */
-type Fingerprint = { state: 'computing' } | { state: 'ready'; file: FullResultsFile } | { state: 'error'; message: string };
-
-/** 80B (R53). */
-const DOWNLOADS_BLOCKED_BY_CHANGES =
-  'Save or discard the changes on this page first: the files are made from the stored validation record.';
-
-/** 80B: hands `bytes` to the browser as a download named `fileName`, exactly as given (R46: nothing is stored). */
-function saveDownload(bytes: Uint8Array, fileName: string, type: string): void {
-  const url = URL.createObjectURL(new Blob([bytes], { type }));
-  const a = document.createElement('a');
-  a.href = url;
-  a.download = fileName;
-  a.click();
-  URL.revokeObjectURL(url);
-}
-
 /** D1, D2, ...: one more than the highest number in use. */
 function nextDeviationId(deviations: DossierDeviation[]): string {
   const numbers = deviations
@@ -231,36 +213,10 @@
   const deviations = editedDeviations ?? dossier?.deviations ?? [];
   const deviationsChanged = editedDeviations !== null || deviationForm !== null;
   const reasonChanged = reasonEdit !== null;
-  // 80D (R64): the STORED value decides signing; an unsaved edit blocks Sign and the downloads.
+  // 80D (R64): the STORED value decides signing; an unsaved edit blocks Sign.
   const platformReportChanged = platformReportEdit !== null;
   const platformReportBlank = (dossier?.platformValidationReport ?? '').trim() === '';
 
-  // 80B Task 2a: the fingerprint of the STORED record shown (never the unsaved edits), computed
-  // again whenever that record is loaded or reloaded. A result for a record no longer shown is dropped.
-  const [fingerprint, setFingerprint] = useState<{ key: string; value: Fingerprint } | null>(null);
-  useEffect(() => {
-    if (!dossier) return;
-    let current = true;
-    const key = dossierVersion;
-    setFingerprint({ key, value: { state: 'computing' } });
-    buildFullResultsFile(dossier).then(
-      (file) => {
-        if (current) setFingerprint({ key, value: { state: 'ready', file } });
-      },
-      (e: unknown) => {
-        if (current) setFingerprint({ key, value: { state: 'error', message: e instanceof Error ? e.message : String(e) } });
-      },
-    );
-    return () => {
-      current = false;
-    };
-    // eslint-disable-next-line react-hooks/exhaustive-deps
-  }, [dossierVersion]);
-  const shownFingerprint: Fingerprint =
-    fingerprint && fingerprint.key === dossierVersion ? fingerprint.value : { state: 'computing' };
-  // R53: the files are made from the stored record only.
-  const downloadsBlockedByChanges = deviationsChanged || reasonChanged || platformReportChanged;
-
   // 79C Task 3b: who signs, and the room their signature has (signatureDataRoom, as signDossier measures).
   const uid = currentUser?.uid ?? '';
   const signerName = uid ? userName(uid).trim() : '';
@@ -509,46 +465,6 @@
     }
   };
 
-  // -- 80B Task 2c/2d: the two downloads (R46: download only, nothing stored) --------------
-
-  const downloadsDisabled = working || shownFingerprint.state !== 'ready' || downloadsBlockedByChanges;
-
-  /** 2c: exactly the bytes the fingerprint was computed from, under the file's own name (R49). */
-  const downloadFullResults = () => {
-    if (downloadsDisabled || shownFingerprint.state !== 'ready') return;
-    saveDownload(shownFingerprint.file.bytes, shownFingerprint.file.fileName, 'text/html');
-  };
-
-  /** 2d: the PDF, built from the stored record again and printed with the SHA-256 shown on screen. */
-  const downloadVerificationReport = async () => {
-    if (!dossier || downloadsDisabled || shownFingerprint.state !== 'ready') return;
-    const shownSha256 = shownFingerprint.file.sha256;
-    setWorking(true);
-    try {
-      const report = await import('../services/validationReport/verificationReportPdf');
-      const file = await buildFullResultsFile(dossier);
-      if (file.sha256 !== shownSha256) {
-        showError(
-          `The SHA-256 of "${dossier.id}" computed again (${file.sha256}) differs from the one on screen ` +
-            `(${shownSha256}). Nothing was downloaded. Reload the page and try again.`,
-        );
-        return;
-      }
-      const company = await report.loadVerificationReportCompany();
-      const bytes = await report.buildVerificationReportPdf({
-        content: file.content,
-        fullResults: { fileName: file.fileName, sha256: file.sha256 },
-        company,
-        generatedAt: new Date(),
-      });
-      saveDownload(bytes, report.verificationReportFileName(dossier.id), 'application/pdf');
-    } catch (e: any) {
-      showError(`The Verification Report could not be made: ${e?.message || String(e)}`);
-    } finally {
-      setWorking(false);
-    }
-  };
-
   const openTrace = (direction: DossierDirectionView, line: ComparisonLine) => {
     try {
       const node = traceFor(direction, line);
@@ -702,13 +618,6 @@
                 onOpenTrace={openTrace}
                 userName={userName}
               >
-                <ReportDownloadsSection
-                  fingerprint={shownFingerprint}
-                  disabled={downloadsDisabled}
-                  blockedByChanges={downloadsBlockedByChanges}
-                  onDownloadPdf={downloadVerificationReport}
-                  onDownloadHtml={downloadFullResults}
-                />
                 {dossier.status === 'draft' && dossier.correctionNo >= 2 && (
                   <CorrectionReasonSection
                     stored={dossier.correctionReason ?? ''}
@@ -844,54 +753,6 @@
     </section>
   );
 }
-
-/**
- * 80B Task 2b: the record's fingerprint (the SHA-256 of its full-results file, R49) and the two
- * downloads (R52). Disabled while the page holds unsaved changes (R53), with the reason.
- */
-function ReportDownloadsSection({
-  fingerprint,
-  disabled,
-  blockedByChanges,
-  onDownloadPdf,
-  onDownloadHtml,
-}: {
-  fingerprint: Fingerprint;
-  disabled: boolean;
-  blockedByChanges: boolean;
-  onDownloadPdf: () => void;
-  onDownloadHtml: () => void;
-}) {
-  return (
-    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm space-y-2" aria-label="Verification Report">
-      {fingerprint.state === 'error' ? (
-        <p role="alert" className="font-medium text-red-700">
-          The fingerprint cannot be computed: {fingerprint.message}
-        </p>
-      ) : (
-        <p className="text-gray-700">
-          SHA-256 of the full-results file:{' '}
-          {fingerprint.state === 'ready' ? (
-            <span data-testid="report-fingerprint" className="font-mono break-all select-all text-gray-900">
-              {fingerprint.file.sha256}
-            </span>
-          ) : (
-            <span className="text-gray-500">computing…</span>
-          )}
-        </p>
-      )}
-      <div className="flex flex-wrap items-center gap-2">
-        <button type="button" onClick={onDownloadPdf} disabled={disabled} className={`${BUTTON} bg-primary-600 text-white hover:bg-primary-700`}>
-          Download Verification Report (PDF)
-        </button>
-        <button type="button" onClick={onDownloadHtml} disabled={disabled} className={`${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-50`}>
-          Download full results (HTML)
-        </button>
-      </div>
-      {blockedByChanges && <p className="text-amber-700">{DOWNLOADS_BLOCKED_BY_CHANGES}</p>}
-    </section>
-  );
-}
 
 /** 79D Task 3c: the reason for a correction of a signed record, written before it starts (R37). */
 function CorrectionForm({
```

## 5. Task 3 — the two test files

### 5a. phase80bReportDownloads.test.tsx (370 → 279 lines, 0 CR, md5 45337af18ef1195ad9afae27d2247766)

The four new tests, in describe `Phase 80J3 (V121) - the old page has no report downloads and no SHA-256 line`:
1. `a. the draft record is shown with Add deviation; no download button, no SHA-256 line, no blocked sentence`
2. `b. the signed record: the same absences; the signed sentence is shown`
3. `c. a record the old report builder refused (snapshotJson "[]"): the page renders, no fingerprint alert`
4. `d. nothing of the old report runs: no PDF build, no company read, no blob, no download`

```diff
--- a/src/services/__tests__/phase80bReportDownloads.test.tsx
+++ b/src/services/__tests__/phase80bReportDownloads.test.tsx
@@ -7,6 +7,7 @@
  * Report PDF (R46, R49, R52, R53). Mocks and spies as phase79bDossierScreen.test.tsx;
  * the shown records are the 80A fixtures (COPIED from phase80aReportContentHtml.test.ts),
  * whose SHA-256 values are known (80A RESULT §6).
+ * Phase 80J3 (V121): the buttons and the SHA-256 line were removed; the tests below check they are gone.
  */
 
 import React from 'react';
@@ -233,138 +234,46 @@
   URL.revokeObjectURL = savedRevoke;
 });
 
-describe('Task 3 - the fingerprint and the downloads on the Template Validation Record page', () => {
-  it('crypto.subtle under jsdom (logged); the page has it either way', () => {
-    console.log(`[phase80b] globalThis.crypto.subtle present under jsdom: ${SUBTLE_UNDER_JSDOM}` +
-      (SUBTLE_UNDER_JSDOM ? '' : ' (this test file installed node:crypto webcrypto)'));
-    expect(typeof SUBTLE_UNDER_JSDOM).toBe('boolean');
-    expect(typeof globalThis.crypto.subtle.digest).toBe('function');
-  });
-
-  it('a. the draft record shows its 64-character SHA-256; both buttons enabled', async () => {
+describe('Phase 80J3 (V121) - the old page has no report downloads and no SHA-256 line', () => {
+  it('a. the draft record is shown with Add deviation; no download button, no SHA-256 line, no blocked sentence', async () => {
     await renderPage(draftRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(DRAFT_SHA256), SLOW);
-    expect(fingerprintShown()).toHaveLength(64);
-    expect(document.body.textContent).toContain(`SHA-256 of the full-results file: ${DRAFT_SHA256}`);
-    expect(button(PDF_BUTTON).disabled).toBe(false);
-    expect(button(HTML_BUTTON).disabled).toBe(false);
-    expect(blockedShown()).toBe(false);
+    expect(document.querySelector('[aria-label="Validation record"]')?.textContent).toContain('force-iso-7500-1-rev3_v2');
+    expect(button('Add deviation')).toBeTruthy();
+    const buttonTexts = [...document.querySelectorAll('button')].map((b) => b.textContent);
+    expect(buttonTexts).not.toContain(PDF_BUTTON);
+    expect(buttonTexts).not.toContain(HTML_BUTTON);
+    expect(document.querySelector('[aria-label="Verification Report"]')).toBeNull();
+    expect(document.querySelector('[data-testid="report-fingerprint"]')).toBeNull();
+    expect(document.body.textContent).not.toContain('SHA-256 of the full-results file');
+    expect(document.body.textContent).not.toContain(BLOCKED);
   });
 
-  it('b. the HTML button downloads exactly the fingerprinted bytes (529,990 B, same SHA-256) under its name', async () => {
-    await renderPage(draftRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(DRAFT_SHA256), SLOW);
-    fireEvent.click(button(HTML_BUTTON));
-    expect(blobs).toHaveLength(1);
-    const bytes = await readBlob(blobs[0]);
-    expect(bytes.length).toBe(529990);
-    expect(createHash('sha256').update(bytes).digest('hex').toUpperCase()).toBe(DRAFT_SHA256);
-    expect([...bytes.slice(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
-    expect(blobs[0].type).toBe('text/html');
-    expect(downloads).toEqual([{ name: 'force-iso-7500-1-rev3_v2_full-results.html', href: 'blob:phase80b-1' }]);
-    expect(revoked).toEqual(['blob:phase80b-1']);
-    expect(window.open).not.toHaveBeenCalled();
+  it('b. the signed record: the same absences; the signed sentence is shown', async () => {
+    await renderPage(signedRecord());
+    const buttonTexts = [...document.querySelectorAll('button')].map((b) => b.textContent);
+    expect(buttonTexts).not.toContain(PDF_BUTTON);
+    expect(buttonTexts).not.toContain(HTML_BUTTON);
+    expect(document.querySelector('[aria-label="Verification Report"]')).toBeNull();
+    expect(document.querySelector('[data-testid="report-fingerprint"]')).toBeNull();
+    expect(document.body.textContent).not.toContain('SHA-256 of the full-results file');
+    expect(document.body.textContent).not.toContain(BLOCKED);
+    expect(screen.getByText('Signed. A signed validation record is never changed or deleted.')).toBeTruthy();
   });
 
-  it('c. the PDF button: the builder gets the shown SHA-256, the record, the company, a valid Date; download only', async () => {
-    await renderPage(draftRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(DRAFT_SHA256), SLOW);
-    fireEvent.click(button(PDF_BUTTON));
-    await waitFor(() => expect(downloads).toHaveLength(1), SLOW);
-    expect(hoisted.buildPdf).toHaveBeenCalledTimes(1);
-    const input = hoisted.buildPdf.mock.calls[0][0] as {
-      content: { record: { id: string } };
-      fullResults: { fileName: string; sha256: string };
-      company: unknown;
-      generatedAt: Date;
-    };
-    expect(input.fullResults.sha256).toBe(fingerprintShown());
-    expect(input.fullResults).toEqual({ fileName: 'force-iso-7500-1-rev3_v2_full-results.html', sha256: DRAFT_SHA256 });
-    expect(input.content.record.id).toBe('force-iso-7500-1-rev3_v2');
-    expect(input.company).toEqual({ name: 'Test Calibration Laboratory', address: '1 Test Road, Bangkok, 10500', logoDataUrl: null });
-    expect(input.generatedAt).toBeInstanceOf(Date);
-    expect(Number.isFinite(input.generatedAt.getTime())).toBe(true);
-    expect(hoisted.getCompanyInfo).toHaveBeenCalledTimes(1);
-    expect(downloads[0].name).toBe('force-iso-7500-1-rev3_v2_verification-report.pdf');
-    expect(blobs[0].type).toBe('application/pdf');
-    expect([...(await readBlob(blobs[0]))]).toEqual([0x25, 0x50, 0x44, 0x46, 0x2d]);
-    expect(window.open).not.toHaveBeenCalled();
-    await waitFor(() => expect(button(PDF_BUTTON).disabled).toBe(false), SLOW);
+  it('c. a record the old report builder refused (snapshotJson "[]"): the page renders, no fingerprint alert', async () => {
+    await renderPage({ ...draftRecord(), snapshotJson: '[]' });
+    expect(document.querySelector('[aria-label="Validation record"]')?.textContent).toContain('force-iso-7500-1-rev3_v2');
+    expect(
+      [...document.querySelectorAll('[role="alert"]')].some((a) => (a.textContent ?? '').startsWith('The fingerprint cannot be computed')),
+    ).toBe(false);
   });
 
-  it('c. a PDF that cannot be made: a toast, nothing downloaded, the buttons usable again', async () => {
-    hoisted.buildPdf.mockRejectedValueOnce(new Error('font missing'));
+  it('d. nothing of the old report runs: no PDF build, no company read, no blob, no download', async () => {
     await renderPage(draftRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(DRAFT_SHA256), SLOW);
-    fireEvent.click(button(PDF_BUTTON));
-    await waitFor(() => expect(toastTexts()).toContain('The Verification Report could not be made: font missing'), SLOW);
+    await new Promise((r) => setTimeout(r, 50));
+    expect(hoisted.buildPdf).not.toHaveBeenCalled();
+    expect(hoisted.getCompanyInfo).not.toHaveBeenCalled();
+    expect(blobs).toEqual([]);
     expect(downloads).toEqual([]);
-    await waitFor(() => expect(button(PDF_BUTTON).disabled).toBe(false), SLOW);
-    expect(button(HTML_BUTTON).disabled).toBe(false);
-  });
-
-  it('d. an unsaved deviation disables both downloads with the reason; discard enables them again', async () => {
-    await renderPage(draftRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(DRAFT_SHA256), SLOW);
-    fireEvent.click(button('Add deviation'));
-    expect(button(PDF_BUTTON).disabled).toBe(true);
-    expect(button(HTML_BUTTON).disabled).toBe(true);
-    expect(blockedShown()).toBe(true);
-    fireEvent.change(document.querySelector('[aria-label="Deviation text"]')!, { target: { value: 'Not saved yet.' } });
-    fireEvent.click(button('Add to list'));
-    expect(button(PDF_BUTTON).disabled).toBe(true);
-    expect(button(HTML_BUTTON).disabled).toBe(true);
-    expect(blockedShown()).toBe(true);
-    // The fingerprint is still the stored record's, not the edited one's.
-    expect(fingerprintShown()).toBe(DRAFT_SHA256);
-    fireEvent.click(button(HTML_BUTTON));
-    expect(blobs).toHaveLength(0);
-    fireEvent.click(button('Discard changes'));
-    expect(button(PDF_BUTTON).disabled).toBe(false);
-    expect(button(HTML_BUTTON).disabled).toBe(false);
-    expect(blockedShown()).toBe(false);
-  });
-
-  it('d. on a correction draft an open reason edit disables them too', async () => {
-    await renderPage({
-      ...draftRecord(),
-      id: 'force-iso-7500-1-rev3_v2_c2',
-      correctionNo: 2,
-      supersedes: 'force-iso-7500-1-rev3_v2',
-      correctionReason: 'Why.',
-    });
-    await waitFor(() => expect(fingerprintShown()).toMatch(/^[0-9A-F]{64}$/), SLOW);
-    expect(button(PDF_BUTTON).disabled).toBe(false);
-    fireEvent.click(button('Change reason'));
-    expect(button(PDF_BUTTON).disabled).toBe(true);
-    expect(button(HTML_BUTTON).disabled).toBe(true);
-    expect(blockedShown()).toBe(true);
-    fireEvent.click(button('Discard reason change'));
-    expect(button(PDF_BUTTON).disabled).toBe(false);
-    expect(button(HTML_BUTTON).disabled).toBe(false);
-    expect(blockedShown()).toBe(false);
-  });
-
-  it('e. the signed record shows 6AA31E57...1D81', async () => {
-    await renderPage(signedRecord());
-    await waitFor(() => expect(fingerprintShown()).toBe(SIGNED_SHA256), SLOW);
-    expect(button(PDF_BUTTON).disabled).toBe(false);
-    expect(button(HTML_BUTTON).disabled).toBe(false);
-  });
-
-  it('f. a record the content builder refuses: the fingerprint alert, the page still renders, both buttons disabled', async () => {
-    await renderPage({ ...draftRecord(), snapshotJson: '[]' });
-    await waitFor(() =>
-      expect([...document.querySelectorAll('[role="alert"]')].map((a) => a.textContent)).toContain(
-        "The fingerprint cannot be computed: Validation record 'force-iso-7500-1-rev3_v2': snapshotJson is not a template object.",
-      ),
-      SLOW,
-    );
-    expect(fingerprintShown()).toBeNull();
-    expect(screen.getByText('Template Validation Record')).toBeTruthy();
-    expect(document.querySelector('[aria-label="Validation record"]')?.textContent).toContain('force-iso-7500-1-rev3_v2');
-    expect(button('Add deviation')).toBeTruthy();
-    expect(button(PDF_BUTTON).disabled).toBe(true);
-    expect(button(HTML_BUTTON).disabled).toBe(true);
   });
 });
```

### 5b. phase80dPlatformValidationField.test.tsx (706 → 698 lines, 0 CR, md5 c7ee32909c42cdc900288d1e1b6b1f8a)

```diff
--- a/src/services/__tests__/phase80dPlatformValidationField.test.tsx
+++ b/src/services/__tests__/phase80dPlatformValidationField.test.tsx
@@ -616,13 +616,10 @@
   );
 
   it(
-    'an unsaved edit blocks Sign and both downloads with their sentences; Discard brings back the saved value',
+    'an unsaved edit blocks Sign with its sentence; Discard brings back the saved value',
     async () => {
       const { spies } = await renderPage([record({ report: REPORT })]);
-      await waitFor(() => expect(fingerprintShown()).toMatch(/^[0-9A-F]{64}$/), SLOW);
       expect(signReasons()).toEqual([]);
-      expect(button(PDF_BUTTON).disabled).toBe(false);
-      expect(button(HTML_BUTTON).disabled).toBe(false);
 
       fireEvent.click(button('Change'));
       expect((labelled('Platform Validation Report text') as HTMLInputElement).value).toBe(REPORT);
@@ -630,16 +627,11 @@
       expect(screen.getByText('Unsaved change: the Platform Validation Report above is not stored yet.')).toBeTruthy();
       expect(button('Sign validation record').disabled).toBe(true);
       expect(signReasons()).toEqual([UNSAVED_SIGN]);
-      expect(button(PDF_BUTTON).disabled).toBe(true);
-      expect(button(HTML_BUTTON).disabled).toBe(true);
-      expect(screen.getByText(DOWNLOADS_BLOCKED)).toBeTruthy();
 
       fireEvent.click(button('Discard Platform Validation Report change'));
       expect(document.querySelector('[aria-label="Platform Validation Report text"]')).toBeNull();
       expect(hasText(section(), REPORT)).toBe(true);
       expect(signReasons()).toEqual([]);
-      expect(button(PDF_BUTTON).disabled).toBe(false);
-      expect(screen.queryByText(DOWNLOADS_BLOCKED)).toBeNull();
       expect(spies.setPlatformValidationReport).not.toHaveBeenCalled();
     },
     HEAVY,
```

Early run of only the two files (before the full suite): phase80b 4/4 passed. phase80d 18/19: the failure was the
known flaky "Fill in: the hint word for word …". Run alone once: **19/19 passed**, exit 0.

## 6. Task 4 — final checks

| Check | Result |
|---|---|
| `npx vitest run --reporter=dot` | **Test Files 1 failed / 323 passed (324); Tests 1 failed / 5901 passed (5902)**, exit 1 (502 s) |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 (`✓ built in 46.15s`; only the usual Rollup `(!)` dynamic-import notices and TREB notices on stderr) |

The count matches the expectation: 324 files, 5902 tests (5907 − 9 + 4).

**The failure:** `src/pages/__tests__/phase80i3cCorrection.test.tsx > 80I3C a-c - Start a correction > a: with approve:
disabled until a reason; asked first; createCorrection(TID, 2, text, uid) once; toast; the new draft shown`.
```
AssertionError: expected [] to include 'Correction draft created.'
 ❯ src/pages/__tests__/phase80i3cCorrection.test.tsx:458:22
    457|     expect(await screen.findByText(`Verification ${CORRECTION_ID}`)).t…
    458|     expect(toasts()).toContain('Correction draft created.');
```
Run alone once: **Test Files 1 passed (1); Tests 15 passed (15)**, exit 0. The file does not name
`TemplateValidationPage` or `validationReport` (case-sensitive grep: no match). It tests the Template Verification
correction flow (80I3C), which this phase did not touch. The baseline run of the same unchanged file passed. Not changed.

**Full-suite rerun (owner's request, same files, 2026-11-25 10:18:58):** `npx vitest run --reporter=dot` →
**Test Files 324 passed (324); Tests 5902 passed (5902)**, exit 0 (388.6 s). The 80I3C failure did not come back.

Dist checks (PowerShell, project folder, after the build):
```
== Get-ChildItem dist\assets -Filter "verificationReportPdf-*"
(nothing)
== Get-ChildItem dist\assets -Filter "verificationReportDownload-*"
Name                                   Length LastWriteTime
verificationReportDownload-DGXbP5wI.js  44085 25-Nov-26 10:07:34 AM
== Select-String -Path dist\assets\*.js -SimpleMatch -List -Pattern "Full comparison results",
     "Download Verification Report (PDF)", "SHA-256 of the full-results file"
(nothing) - texts matches: 0
== Get-ChildItem dist\assets -Filter "TemplateValidationPage-*"
Name                               Length LastWriteTime
TemplateValidationPage-NiHnDqxz.js  81392 25-Nov-26 10:07:34 AM
```
All four pass.

## 7. Files newer than this prompt outside docs/

Prompt LastWriteTime: 2026-11-23 17:23:15. Command (run after the build):
```
$t = (Get-Item docs\PHASE_80J3_PROMPT_OLD_REPORT_BUTTONS.md).LastWriteTime
Get-ChildItem -Recurse -File -Force | Where-Object { $_.LastWriteTime -gt $t -and
  $_.FullName -notmatch '\\(node_modules|\.git|dist|docs|LIMS-New-Backup)\\' }
```
Output:
```
25-Nov-26 9:54:11 AM C:\Users\seela\Desktop\LIMS-New\src\pages\TemplateValidationPage.tsx
25-Nov-26 9:54:11 AM C:\Users\seela\Desktop\LIMS-New\src\services\__tests__\phase80bReportDownloads.test.tsx
25-Nov-26 9:54:11 AM C:\Users\seela\Desktop\LIMS-New\src\services\__tests__\phase80dPlatformValidationField.test.tsx
```
These are exactly the page and the two test files. `.claude/` (the worktree included) has nothing newer. `dist/` was
rewritten by the required build.

## 8. Where the prompt was wrong, and choices it did not decide

Wrong or inexact:
1. **Done when 1 is not met as written.** The final run's only failure (`phase80i3cCorrection` "a: with approve …") is
   not on the known-flaky list. It passes alone, is unrelated to the edited page, and passed in today's baseline. It
   looks like a timing race under full-suite load: the toast is read straight after `findByText`. The owner or planner
   decides whether to add it to the flaky list or rerun the suite. Note: the hosting predeploy runs `npm test`, so it
   can stop the deploy the same way. A full rerun of the unchanged files then passed 324 / 5902 with no failure (§6).
2. Context said the listed identifiers survive "only in the two comment lines (old :18 and :234)". Old :234 contains
   none of the listed identifiers (it says "the downloads", which is not in the list). After the edit the only hit is
   `validationReport/` at the new :19, which is what Task 2's check expects.
3. Baseline note: the 80J2 final run had 1 failure; today's baseline was fully green (324 / 5907).
4. Not a prompt error, but relevant to "tsc 0": `tsconfig.json` excludes `src/**/__tests__/**/*` and `*.test.ts(x)`
   (:27-32). tsc therefore does not type-check the two edited test files; only vitest ran them, without type checking.
   phase80bReportDownloads.test.tsx now has unused imports/helpers (createHash, fireEvent, readBlob, toastTexts,
   fingerprintShown, blockedShown, DRAFT_SHA256, SIGNED_SHA256, SLOW). Task 3 says to keep them, and
   `noUnusedLocals` is false anyway.

Choices made that the prompt left open:
- New tests a/b use an inline `[...document.querySelectorAll('button')].map((b) => b.textContent)` for "no button has
  the text". No new helper was added ("only the file's existing ... helpers").
- Test b checks the signed sentence with `screen.getByText(...)` (it is a `<p>` holding exactly that text, page :831
  before the edit).
- Test c checks `[role="alert"]` texts with `.startsWith('The fingerprint cannot be computed')`, right after
  `renderPage` (no wait: nothing can now produce it).
- No per-test timeouts; `SLOW` was not needed (each new test took 1.9-3.3 s).
- The 80D test at :618: deleting :622 leaves `signReasons()` straight after `renderPage` (which already waits for
  'Loading…' to go). It passed in the two-file run, the alone run and the full run.
- Edits were made on scratchpad copies during the baseline run, so the baseline ran on unedited files. They were copied
  in only after the baseline and tsc finished.
