# Phase 65A2 — RESULT: date format for certificate and data-record dates (Builder)

Built 2026-10-26 on `feature/trace-ui`. Uncommitted. Nothing deployed, no Firestore touched.
Nothing prints differently until the owner picks a format in the Builder: an absent `dateFormat` / `dueDateFormat`
prints exactly as before (proved by tests on the old code and the new code).

## 1. Pre-work and test counts

```
git branch            → * feature/trace-ui  (others: feature/analysis-module, feature/calculation-trace,
                         feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145,
                         recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  b0a48b8 [feature/trace-ui]   (one worktree only)
git status            → the uncommitted work of earlier phases (28 M, many ??), as expected
node processes        → only 8 × @modelcontextprotocol/server-pdf (npx-cli.js / dist\index.js under
                         C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...). No dev server,
                         nothing running from LIMS-New-Backup.
```

| Run | Files | Tests | Failures | Exit |
|---|---|---|---|---|
| Baseline (before any change) | 249 passed | 4306 passed | 0 | 0 (no RPC timeout this time) |
| After | 251 passed | 4386 passed | 0 | 1, only from the known worker error `Timeout calling "onTaskUpdate"`, no failing test |

After = baseline + 2 new files + 80 new tests. `npx.cmd tsc --noEmit` exit 0. `npm.cmd run build` exit 0 (only the
usual >500 kB chunk warning).

A first after-run was cut off: vitest stopped mid-run with no summary, and tsc/build exited -1073741205 (0xC000013A, Ctrl-C).
It was run again in full; the figures above are from that second run.

Anchors re-located by content (before editing). All matched the prompt:
- ElementPropertiesPanel.tsx: `dataSourceType` memo :394-405; Date Format block :863-888, options :872-885 (:886 is
  `</select>`); standards panel `if (element.type === 'standards-table')` :2660; Column layout :2727-2742; Manufacturer
  :2743-2757.
- renderStandardsTable.ts: `DUE_DATE_FORMAT` :60; `standardsTableCells` :75 (:88); `standardsTableManufacturerCells` :121
  (:135); `dataRecordStandardsTableCells` :204 (:241); `renderDataRecordStandardsTable` :369 (:376);
  `renderStandardsTable` :475 (:494-495).
- types.ts: `StandardsTableElement` :563-586, `columnsLayout` :578, `showManufacturer` :585.
- pdfDataResolver.ts: `isRecordSignatureKey` :45, `isRecordDirectionRemarkKey` :58.
- pdfTemplateRenderer.ts (read only): `formatDate` :717-759; text date branch :932-949.

## 2. The gate (new tests first, on the unchanged code)

Run of the two new files before any source edit: **26 failed | 54 passed (80)**. Every failure needed new code:

```
TypeError: isRecordDateKey is not a function / RECORD_DATE_KEYS is not iterable      (13 tests)
AssertionError: expected '05/10/2026' to be 'October 5, 2026'                         (3 cell functions)
AssertionError: expected [] to have a length of 2 but got +0                          (3 render layouts)
AssertionError: expected null not to be null / Cannot read properties of null         (3 Date Format panel tests)
TestingLibraryElementError: Unable to find a label with the text of: Due Date format  (4 standards panel tests)
```

These passed on the old code, so the "nothing moves" baseline holds:
- all 5 keys × {Date, `{ toDate() }`, `'2026-10-05'`}: `'DD/MM/YYYY'` and no `dateFormat` both print `05/10/2026`;
- the three cell functions and all three drawn layouts print Due Date `05/10/2026` with no format;
- the renderer already honoured `'MMMM D, YYYY'` on these keys (all 15 cases print `October 5, 2026`), the 12 months
  print `January 1, 2026` … `December 1, 2026`, and 25 Dec prints `December 25, 2026`. This confirms the prompt:
  no renderer change was needed for text elements.

After the edits: **80 / 80 pass**.

### Type of each key in the print context (from the code)

| Key | Type | Evidence |
|---|---|---|
| `record.contextSnapshot.job.receivedDate` | `yyyy-mm-dd` string (or '') | types/index.ts:1266 `receivedDate: string;` · calibrationRecordService.ts:1210 `return job.startDate \|\| job.receivedDate \|\| '';` · JobModal.tsx:2501-2504 `type="date"` `value={form.startDate}` (startDate confirmed; the prompt marked it unverified) |
| `record.contextSnapshot.item.calibrationDate` | `yyyy-mm-dd` string (or '') | types/index.ts:1280 `calibrationDate: string;` · calibrationRecordService.ts:1268 `calibrationDate: item.calibrationDate \|\| '',` · JobModal.tsx:3381-3382 and :3505 `type="date"`; ServiceRequestModal.tsx:1039-1041 `type="date"` (portal/request path) |
| `record.approvedAt` | Date | types/index.ts:1458 `approvedAt?: Date;` · calibrationRecordService.ts:1084 `approvedAt: docData.approvedAt?.toDate() \|\| undefined,` |
| `record.reviewerSignature.signedDate` | Date | types/index.ts:189 `signedDate: Date;` · calibrationRecordService.ts:1082 `signedDate: docData.reviewerSignature.signedDate?.toDate() \|\| new Date()` |
| `record.approverSignature.signedDate` | Date | calibrationRecordService.ts:1087, same pattern |

So the STOP condition does not apply. A legacy string in another shape (none is written by any form found) would still
never reach `formatDate`: the elements are `dataSource.type: 'text'`, and the renderer (:937-941) formats only a Date, a
Timestamp or an ISO string, otherwise it prints the string as stored.

## 3. Files changed

| File | Change |
|---|---|
| `src/services/pdfDataResolver.ts` | `RECORD_DATE_KEYS` (the 5 keys, in order) and `isRecordDateKey(key)` (exact match), :63-79 |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | import :13; `DATE_FORMAT_OPTIONS` constant :42-60 (same 13 values/labels/order); memo :421-423 (no discovery entry + record date key → 'date'); Date Format select maps the constant, '' option still last :894-897; "Due Date format" select in the standards Style section, both layouts :2770-2785 |
| `src/modules/pdf-template-builder/types.ts` | `StandardsTableElement.dueDateFormat?: string` with comment :586-590 |
| `src/services/pdf-renderers/renderStandardsTable.ts` | optional last param `dueDateFormat = DUE_DATE_FORMAT` on the three cell functions (:78, :125, :210, used :89, :137, :244); both render paths pass `element.dueDateFormat` (:379, :497-498). Nothing else in the file. |
| `src/services/pdf-renderers/__tests__/phase65a2RecordDateFormat.test.ts` | new, 71 tests |
| `src/modules/pdf-template-builder/components/__tests__/phase65a2DateFormatControls.test.tsx` | new, 9 tests |
| `docs/PHASE_65A2_RESULT.md`, `docs/PHASE_65A_STATUS.md` (row 65A2 only) | report |

`git status --short` before/after (saved snapshots compared):

```
+  M src/services/pdfDataResolver.ts
+ ?? src/modules/pdf-template-builder/components/__tests__/phase65a2DateFormatControls.test.tsx
+ ?? src/services/pdf-renderers/__tests__/phase65a2RecordDateFormat.test.ts
```

(plus this RESULT). `ElementPropertiesPanel.tsx`, `types.ts` and `renderStandardsTable.ts` were **already** ` M` from
earlier uncommitted phases, so git status cannot show them as new; their 65A2 hunks are exactly the lines listed above
(every one carries a "Phase 65A2" comment or the new `dueDateFormat` / `DATE_FORMAT_OPTIONS` / `isRecordDateKey` name).
All four source files are LF and stayed LF. No script, renderer, canvas or Job PDF file touched.

## 4. Existing tests

No existing test was edited. Only the two new test files were created.

## 5. ขั้นตอนตรวจสำหรับเจ้าของ (Owner steps)

**ตรวจก่อน (ห้ามกด Save ระหว่างตรวจ):**
1. เปิด dev server: `npm.cmd run dev` แล้วเข้าเมนู **PDF Templates** → เปิด "Crosshead Displacement ASTM E2309 Certificate"
2. คลิกกล่องค่าของ **Calibration Date** → แผงขวาจะมีช่อง **Date Format** (ค่าที่เห็นคือ DD/MM/YYYY)
   คลิกกล่อง **Request No.** → ต้อง **ไม่มี** ช่อง Date Format
3. คลิกตาราง **Reference Standards** → ในหัวข้อ Style ใต้ช่อง Manufacturer จะมีช่อง **Due Date format** แสดง DD/MM/YYYY
4. ปิดโดย **ไม่ Save** → เปิดดูใบรับรองของ record เดิม → ต้องเหมือนเดิมทุกอย่าง (วันที่ยังเป็น DD/MM/YYYY)

**เมื่อพร้อมเปลี่ยนจริง** (ทำใน 3 template: Force Certificate, Force Data Record, Crosshead Certificate):
1. คลิกกล่องวันที่แต่ละกล่อง → ช่อง **Date Format** → เลือก **"Long date (e.g., February 24, 2026)"**
   - Certificate (Force และ Crosshead): Received Date, Calibration Date, Issued Date และกล่องวันที่ใต้ลายเซ็นของผู้ทบทวนและผู้อนุมัติ
   - Force Data Record: Cal. Date, Recorded Date, Reviewed Date
2. คลิกตาราง **Reference Standards** → **Due Date format** → เลือก **"Long date (e.g., February 24, 2026)"**
3. กด **Save** → ระบบสร้าง **template version ใหม่** ทุกครั้งที่ Save
4. ใบรับรองที่ **อนุมัติแล้ว** ยังผูกกับ version เดิม (ล็อกไว้ตั้งแต่ 50G2) → พิมพ์ซ้ำยังเป็น DD/MM/YYYY ตามเดิม
5. เปิด Draft preview ของ record ใหม่ → วันที่ต้องเป็นแบบ "October 5, 2026"

**สิ่งที่ควรดูใน Draft preview** (คำนวณจากความกว้างใน script และขนาดอักษร Helvetica โดยประมาณ ยังไม่ได้วัดจาก PDF จริง):
- Crosshead Certificate: ช่อง Due Date กว้างแค่ 12% ของตาราง (มีคอลัมน์ Manufacturer) วันที่ยาว เช่น "September 30, 2026"
  จะถูก **ย่อตัวอักษรลง** (ต่ำสุด 6 pt) เพราะช่องนี้ไม่ตัดบรรทัด
- Force Data Record: กล่อง Cal. Date / Recorded Date / Reviewed Date กว้าง 56–58 pt; วันที่ยาวที่ 8 pt อาจไม่พอดีในบรรทัดเดียว

## 6. What in the prompt proved wrong or loose

1. "Date Format options :872-886": the options are :872-885; :886 is `</select>`. Minor.
2. "Job Start Date … unverified, confirm": confirmed, `type="date"` at JobModal.tsx:2501-2504.
3. "applies … whenever the value is … an exact ISO date string": the renderer's regex (:940) also accepts an ISO
   date-time string (`yyyy-mm-ddThh:mm…`). This does not matter for these keys.
4. Pre-existing and unchanged (the constraint was to keep the select identical): the option `''` is labelled
   "Default (ISO format)", but on these keys the renderer prints `element.dateFormat || 'DD/MM/YYYY'`. Choosing it
   therefore prints DD/MM/YYYY, not ISO, and the select then shows DD/MM/YYYY again (`value={textEl.dateFormat ||
   'DD/MM/YYYY'}`). Not fixed here.
5. `dueDateFormat` is passed through as stored. Absent or `undefined` → DD/MM/YYYY. An empty string `''` (which the panel
   never writes) would reach `formatDate` as no format and print the short display form. Out of scope; noted only.
6. The Done-when step "the suite = baseline + the new tests only" holds (249 → 251 files, 4306 → 4386 tests).
   As before, vitest still exits 1 because of the known RPC timeout.
