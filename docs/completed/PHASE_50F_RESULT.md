# Phase 50F — Result: a voided record never prints

Date: 2026-10-16. Prompt: `docs/PHASE_50F_PROMPT_VOIDED_NO_PRINT.md`. Nothing committed.

## 1. Pre-work output

```
> git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

> git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

> git status
273 short-status entries (modified + untracked), the expected uncommitted Phase 48–50 work.

> Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine
ProcessId 25528  "C:\Program Files\nodejs\\node.exe" "C:\Program Files\nodejs\\node_modules\npm\bin\npm-cli.js" "run" "dev"
ProcessId 548    "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
ProcessId 10492, 21544, 19960, 6324  npx -y @modelcontextprotocol/server-pdf --stdio   (PDF viewer tool, not the app)
ProcessId 6528, 8844, 33876          C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\server-pdf\dist\index.js --stdio
```

- Branch `feature/trace-ui`, one worktree (`C:\Users\seela\Desktop\LIMS-New`).
- The dev server (vite, PID 548) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from `LIMS-New-Backup`.

## 2. Test counts and tsc

| Run | Test files | Tests | tsc |
|---|---|---|---|
| Baseline (before any edit) | `Test Files  192 passed (192)` | `Tests  3437 passed (3437)` | `npx tsc --noEmit` exit 0, no output |
| Final, run 1 | `Test Files  1 failed \| 193 passed (194)` | `Tests  1 failed \| 3451 passed (3452)` | exit 0, no output |
| Final, run 2 (rerun once, as the prompt says) | `Test Files  194 passed (194)` | `Tests  3452 passed (3452)` | — |

Run 1's one failure was the known flaky timeout from `PHASE_50_STATUS.md` "Open items" (line 166):
`pdfTemplateRenderer.test.ts` › "treb-table uses Thai-safe font pipeline for normal and merged cells", 5025 ms, under
full-suite load. It passed in run 2. **It repeated, so per the status note it is now noted here: 50C and 50F.**

3452 = 3437 + 13 (service file) + 2 (page file). No existing test was edited.

## 3. Anchors (verified by content)

| Prompt says | Found | Match |
|---|---|---|
| print service 6,553 bytes, mtime 2026-10-12 | 6,553 bytes, 2026-10-12 20:42 | yes |
| RecordEntryPage 82,697 bytes, mtime 2026-10-16 | 82,697 bytes, 2026-10-16 15:13, 1,719 lines | yes |
| `:34` `RecordNotPrintableError` | `:34` | yes |
| `:36` comment "Voided is Phase 50F's" | `:36` | yes |
| `:37-42` `WATERMARK_BY_STATUS`, no voided entry | `:37-42` (draft/committed/reviewed "DRAFT", superseded "SUPERSEDED — SEE REVISION") | yes |
| `:49` empty `assertPrintable(_record)` | `:49` | yes |
| called at `:111` (validate) and `:122` (generate), before the pinned template | `:111`, `:122`, both before `resolvePinnedTemplate` | yes |
| Page `:1673-1688` generator, at every status | comment `:1673-1676`, `<TemplateBasedRecordPdfGenerator>` `:1677-1687`, no status condition | yes (shifted by 1) |
| Page `:1664` Void button hidden for voided | `:1664` `{isAdmin && record.status !== 'voided' && (` | yes |
| loadRecord "near line 207" | `:251` | shifted, same meaning |
| service test `:97-101` no voided in the list | `:97-101`, list is draft/committed/reviewed/approved/superseded | yes |
| service test `:192-207` watermark per status | approved-clean test `:192-196`, per-status `it.each` `:198-207` | yes |
| hook `:96` validate | `validateTemplate` defined `:88`, record call `:97` | shifted, same meaning |
| hook validate catch `:117-118`, generate catch `:80-81` | `:117-118` and `:80-81` (generate call itself `:62`) | yes |
| record print reached only through `useTemplatePdfWorkflow.ts` | grep in `src/`: only callers of `recordTemplatePrintService` are that hook (`:62`, `:97`); `assertPrintable` used only in the service and its test | yes |

No mismatch in meaning, so the work went on.

## 4. Task 1.3 — what the recycle-bin link opens

**Answer: never the voided record.** It opens the item's live record, and **if the item has no live record left, opening
the link creates a brand-new Draft record.**

The link (`src/pages/VoidedRecordsPage.tsx:211`) points at the item, not the record:

```tsx
<Link to={`/jobs/${r.jobId}/items/${r.itemId}/record`} className="text-primary-600 hover:underline">
```

`RecordEntryPage.loadRecord` (`src/pages/RecordEntryPage.tsx:258-266`) resolves by item:

```ts
const resolution = await calibrationRecordService.resolveRecordForItem(jobId, itemId);
let record: CalibrationRecord;
if (resolution.action === 'create') {
  const newId = await calibrationRecordService.createDraftRecord(jobId, itemId, currentUser.uid);
```

`resolveRecordForItem` (`src/services/calibrationRecordService.ts:1325-1330`) reads only live records:

```ts
const records = await this.getRecordsForItem(jobId, itemId);
const current = records.find((r) => r.status !== 'superseded');
if (!current) return { action: 'create' };
```

and `getRecordsForItem` (`:1235`) drops voided ones:

```ts
return excludeVoided(snapshot.docs.map((d) => documentToRecord(d.data(), d.id)));
```

So the page shows a voided record in exactly one situation: straight after **Void Record** on the page itself —
`handleVoid` (`RecordEntryPage.tsx:1051-1052`) re-reads that same record by id:

```ts
const refreshed = await calibrationRecordService.getRecordById(record.id);
if (refreshed) setState({ ...state, record: refreshed });
```

Leaving the page or reloading loses it. Nothing in `VoidedRecordsPage` or `loadRecord` was changed.

## 5. Diffs (only my hunks)

Both files had uncommitted changes before this phase. I copied both files before editing and diffed against those
copies, so **every hunk below is mine and only mine**. The pre-existing uncommitted changes are not shown.

```diff
--- a/src/services/recordTemplatePrintService.ts (before 50F)
+++ b/src/services/recordTemplatePrintService.ts
@@ -18,7 +18,8 @@
  * records get "DRAFT" stamped on every page, superseded ones "SUPERSEDED"
  * (reusing documentPdfService's existing addWatermark helper), so a working
  * copy or a historical record is never mistaken for the current, approved
- * certificate. Only 'approved' prints clean.
+ * certificate. Only 'approved' prints clean. A voided record never prints or
+ * previews at all (Phase 50F) — assertPrintable refuses it.
  */
 
 import type { PdfTemplate } from '../modules/pdf-template-builder/types';
@@ -33,7 +34,7 @@
 /** Thrown when a record cannot be printed at all (see assertPrintable). */
 export class RecordNotPrintableError extends Error {}
 
-/** Phase 50C2 (P2): one word for every status before Approved. Voided is Phase 50F's. */
+/** Phase 50C2 (P2): one word for every status before Approved. Voided has none — it never prints (Phase 50F). */
 const WATERMARK_BY_STATUS: Partial<Record<CalibrationRecord['status'], string>> = {
   draft: 'DRAFT',
   committed: 'DRAFT',
@@ -42,11 +43,16 @@
 };
 
 /**
- * The one place a record's status can refuse printing. Since Phase 50C2 (P1)
- * no status does — a draft prints as a DRAFT-watermarked preview. Kept, and
- * still called by validateTemplate and generatePdfBlob, for later status rules.
+ * The one place a record's status can refuse printing, called by
+ * validateTemplate and generatePdfBlob before anything else is read. Since
+ * Phase 50C2 (P1) a draft prints as a DRAFT-watermarked preview; since Phase
+ * 50F a voided record is refused outright. Every other status prints.
  */
-export function assertPrintable(_record: CalibrationRecord): void {}
+export function assertPrintable(record: CalibrationRecord): void {
+  if (record.status === 'voided') {
+    throw new RecordNotPrintableError('This record is voided. A voided record cannot be printed.');
+  }
+}
 
 /** Resolves the record's PINNED template snapshot — never the live template document (ADR-005). */
 export async function resolvePinnedTemplate(record: CalibrationRecord): Promise<RecorderTemplate> {
```

```diff
--- a/src/pages/RecordEntryPage.tsx (before 50F)
+++ b/src/pages/RecordEntryPage.tsx
@@ -1671,21 +1671,27 @@
           </button>
         )}
         {/*
-          Phase 50C2 (P1): at every status. A draft opens a DRAFT-watermarked
-          preview, evaluated from the screen as Commit would; nothing is saved.
+          Phase 50C2 (P1): at every status except voided. A draft opens a
+          DRAFT-watermarked preview, evaluated from the screen as Commit would;
+          nothing is saved. Phase 50F: a voided record never prints or previews
+          (assertPrintable refuses it too); its data stays viewable here.
         */}
-        <TemplateBasedRecordPdfGenerator
-          record={record}
-          getDraft={record.status === 'draft' ? () => ({ ...record, ...onScreenDraftFields() }) : undefined}
-          trigger={
-            <button
-              type="button"
-              className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
-            >
-              {record.status === 'draft' ? 'Preview Certificate (Draft)' : 'Print Certificate'}
-            </button>
-          }
-        />
+        {record.status !== 'voided' ? (
+          <TemplateBasedRecordPdfGenerator
+            record={record}
+            getDraft={record.status === 'draft' ? () => ({ ...record, ...onScreenDraftFields() }) : undefined}
+            trigger={
+              <button
+                type="button"
+                className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
+              >
+                {record.status === 'draft' ? 'Preview Certificate (Draft)' : 'Print Certificate'}
+              </button>
+            }
+          />
+        ) : (
+          <span className="text-xs text-gray-500" data-testid="voided-no-print">A voided record cannot be printed.</span>
+        )}
       </div>
 
       {showReview && (
```

`WATERMARK_BY_STATUS` entries and the watermark loop are unchanged. The generator block is the same code, re-indented by
two spaces inside the condition.

## 6. Files created or changed

| File | |
|---|---|
| `src/services/recordTemplatePrintService.ts` | changed (Task 2) |
| `src/pages/RecordEntryPage.tsx` | changed (Task 3) |
| `src/services/__tests__/phase50fVoidedNoPrint.test.ts` | new, 13 tests |
| `src/pages/__tests__/phase50fVoidedNoPrintButton.test.tsx` | new, 2 tests |
| `docs/PHASE_50F_RESULT.md` | new (this file) |

Checked by modification time: no other file in `src/` or `docs/` changed this session. `npm test` also rewrites
`test-results/vitest-report.json`, which `.gitignore:66` ignores.

How the tests were proved:
- The page test was run once against the **pre-50F** `RecordEntryPage.tsx` (a saved copy, put back temporarily): the
  voided test failed (`Unable to find an element by: [data-testid="voided-no-print"]`), the approved test passed. The
  50F version was then put back and checked byte-identical with `cmp`.
- The service test's voided cases cannot pass against the old empty `assertPrintable`, since nothing would throw.

## 7. What in the prompt proved wrong or incomplete

1. **The "Done when" screen check cannot be done as written.** "Open Voided Records → click the voided test record →
   no Print Certificate button" never shows the voided record (§4). Worse, if that item has no other live record,
   **clicking the link creates a new Draft record**. The prompt made this check depend on the Task 1.3 answer, so it is
   not a stop. §8 gives the check that does work.
2. **Task 4B's fallback said "mock voidRecord and the refreshed getRecordById".** That was not needed: the harness uses
   the real services over the fake Firestore, so the page's own Void flow ran without mocks. A voided record could not
   be loaded directly (§4), so the Void flow was the only route.
3. **The 50E harness could not be copied unchanged.** It stubs `TemplateBasedRecordPdfGenerator` as `() => null`, so
   with it no "Print Certificate" button would ever render and the approved-record check could not pass. The new file
   only uses a stub that renders its `trigger`. My first draft also built `currentUser` inline in the `useAuth` mock. That
   makes a new object on every render, `loadRecord` depends on `currentUser`, and the page reloaded forever (the test
   hung). The fix copies 50E's stable `vi.hoisted` user. The existing harness file was not edited.
4. Line shifts only, with the same meaning: loadRecord `:251` (not ~207); hook validate call `:97` (not `:96`); page
   generator `:1677-1687` (not `:1673-1688`).
5. Unchanged on purpose: the file header still says superseded records get "SUPERSEDED", but the actual stamp is
   "SUPERSEDED — SEE REVISION". That is imprecise rather than wrong, and outside the comments Task 2 named.
6. Checked: the prompt's "missing-data Continue → '-'" is right. The service passes `missingDataLabel: 'N/A'`, but the
   renderer prints its own `MISSING_DATA_LABEL = '-'` (`pdfTemplateRenderer.ts:95`). Not touched.

## 8. สำหรับเจ้าของระบบ — วิธีดูบนหน้าจอ

1. ใช้บัญชี admin เปิดใบบันทึกของ **งานทดสอบ** (ห้ามใช้งานจริง) แล้วกด "Void Record" ใส่เหตุผล แล้วกดปุ่ม "Void Record" ในหน้าต่างเพื่อยืนยัน
2. หน้าจอจะยังอยู่ที่ใบเดิม สถานะเป็น Voided ปุ่ม "Print Certificate" / "Preview Certificate (Draft)" จะหายไป และมีข้อความสีเทา "A voided record cannot be printed." ขึ้นแทน
3. **อย่าตรวจผ่านลิงก์ในหน้า Voided Records** ลิงก์นั้นไม่ได้เปิดใบที่ถูก void แต่เปิดใบที่ยังใช้งานอยู่ของรายการนั้น และถ้ารายการนั้นไม่มีใบที่ยังใช้งานอยู่ ระบบจะ **สร้างใบร่าง (Draft) ใหม่ทันที**
4. ใบที่ Approved ยังพิมพ์ได้ตามเดิมโดยไม่มีลายน้ำ ส่วนใบ Draft/Committed/Reviewed ยังมีลายน้ำ DRAFT และใบ Superseded ยังมีลายน้ำ SUPERSEDED เหมือนเดิม
5. ตรวจเสร็จแล้วสามารถกู้คืน (Restore) ใบทดสอบนั้นได้จากหน้า Voided Records ตามปกติ
