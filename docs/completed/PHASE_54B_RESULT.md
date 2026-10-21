# Phase 54B — Result: data record PDF (module, button, watermark, layout lock)

**Built 2026-10-20.** Uncommitted, undeployed. **218 files / 3748 tests, all green; tsc 0.**
No STOP condition fired. Seven things in the prompt were wrong or incomplete; none changes the
certificate (§9).

---

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 342 lines of earlier uncommitted work (phases 45B onward), as expected; not touched except the files in §3 |
| Dev server | PID 26232 `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (parent PID 4208 `npm run dev`). Nothing runs from LIMS-New-Backup. The other node processes are the PDF viewer MCP server (`@modelcontextprotocol/server-pdf`) |
| Baseline `npm.cmd test` | **215 files / 3699 tests**, all passed |
| Baseline `npx.cmd tsc --noEmit` | exit 0 |

---

## 2. Task 1 — Gate answers

### a. Anchors and file sizes
All seven file sizes match exactly: 6,650 / 6,927 / 7,221 / 16,791 / 83,058 / 16,690 / 49,018.
Every anchor checked matches, except:

| Prompt says | Actually |
|---|---|
| RecordEntryPage voided span at `:1692` | `:1692` is `) : (`; the span is at `:1693` (the generator is `:1679-1691`) |
| 50G2 rules test keeps the records SHA-256 at `:104-107` | the constant is at `:47`, the test at `:101-104` |
| "Reviewed can only go to Approved, Superseded or Voided (firestore.rules:381-412)" | `:381-412` holds Committed→Reviewed, Reviewed→Approved and →Superseded. Reviewed→Voided is at `:435-447`. Voided→restore (`:456-461`) can bring a record **back** to Reviewed, so the lock stays valid. The planner's conclusion still holds: a Reviewed lock never needs undoing |

Verified as stated: `types.ts:571` (scope), `:637` / `:652` (layout types); `templateModules.ts:8`, `:11-16`;
`PdfTemplateBuilderModal.tsx:13,954`; `PdfTemplateManagerModal.tsx:15,18,231`; `TemplateSelectorModal.tsx:60-62`;
`certificateLayoutService.ts:27-28,30,69,165`; `recordTemplatePrintService.ts:39,117,124,137`;
`useTemplatePdfWorkflow.ts:60-62,95-97`; the generator anchors from `:90` to `:412`, and every text anchor;
`pdfTemplateService.ts:32,326,327-334`; `firestore.rules:471-492,497`; `addPanelCatalog.ts:211` (`record.reviewerSignature`).

### b. The 8 test files that mock the generator
None breaks when the page renders two generators.

| File | Mock renders | Breaks? |
|---|---|---|
| `src/modules/recorder/components/__tests__/phase50d3RemarkBox.test.tsx:53` | `null` | no |
| `src/pages/__tests__/phase49f2RecordEntryDirections.test.tsx:43` | `null` | no |
| `src/pages/__tests__/phase49g2RecordDirectionInputs.test.tsx:36` | `null` | no |
| `src/pages/__tests__/phase49hTemperatureInstrument.test.tsx:36` | `null` | no |
| `src/pages/__tests__/phase49jTestDataRecordPreview.test.tsx:53` | `null` | no |
| `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx:65` | `null` | no |
| `src/pages/__tests__/phase50eSignOffPosition.test.tsx:61` | `null` | no |
| `src/pages/__tests__/phase50fVoidedNoPrintButton.test.tsx:62` | its `trigger` | no. It queries by exact name: `:206`, `:219`, `:230` look for 'Print Certificate' and `:220`, `:232` for 'Preview Certificate (Draft)'. "Print Data Record" is a different name. `voided-no-print` (`:207`, `:218`, `:231`) stays one span |

The only other test that names RecordEntryPage, `recordEntryEnvironmentWiring.test.tsx`, does not render the page (see its `:7-9`).

### c. Tests that fail once TEMPLATE_MODULES has a fifth entry
| Test | Line | Fix |
|---|---|---|
| `templateModules.test.ts` "lists the four modules…" | `:10-15` `toEqual([...])` | add the new module's line (pre-approved) |
| `PdfTemplateBuilderModal.phase48f.test.tsx` | `:98-104` options list | add the new label (pre-approved) |
| `PdfTemplateManagerModal.phase48f.test.tsx` | `:74-81` options list | add the new label before 'Not assigned' (pre-approved) |

**`PdfTemplateManagerModal.phase48f.test.tsx:94` is settled:** `visibleNames()` counts the template **cards** shown under "All" (4 templates), not modules. It is unchanged.
The `it.each` in `templateModules.test.ts:18-26` would not fail, but it is part of the module list the prompt names (`:9-22`), so it also gained the new module's row (same kind).
No other test enumerates modules: `PdfTemplateManagerModal.phase48g.test.tsx:77-78` and `TemplateSelectorModal.phase48f.test.tsx:57,67,70` name single labels only.

### d. Tests that pin the lock service or resetVersions
| Test | What it pins | After the refactor |
|---|---|---|
| `phase50g2CertificateLayout.test.ts` | collection paths `certificateLayouts/`, `certificateLayoutEvents/…` (`:102-105,137`); messages `:147`, `:203`, `:283`, `:291`; refused statuses incl. reviewed (`:141`) | passes unchanged: the certificate instance keeps its collections, statuses and every message character for character |
| `phase50g2CertificateLayoutScreens.test.tsx` | mocks `certificateLayoutService` module with **only** the certificate singleton (`:44-52`); every certificate text and `data-testid="certificate-layout"` | passes unchanged. This only works because the generator touches `dataRecordLayoutService` only when `document="dataRecord"`; vitest's mock refuses a missing export only when it is read |
| `firestoreRulesCertificateLayouts.phase50g2.test.ts` | certificate blocks after records; next block after events is recordNumberCounters (`:88`); records SHA (`:101-104`) | passes unchanged: the new blocks go after recordNumberCounters |
| `phase50g3PdfTemplateVersionReset.test.ts` | USED message (`:44`), refusal via certificateLayoutEvents (`:175-204`), store byte-identical | passes unchanged: the extra queries read only and find nothing |
| `phase50g3PdfTemplateVersionReset.test.tsx` | mocks `pdfTemplateService.resetVersions` | unaffected |

### e. Does any rules block read certificateLayoutEvents?
**No.** `firestore.rules` names it only in its own match block (`:484`). The reset check is client-side
(`pdfTemplateService.resetVersions`), so the data-record events need only the client change made here.

### f. Exhaustive readers of PdfTemplateScope
**None.** The readers are `PdfTemplateBuilderModal.tsx:24,34,949`, `TemplateSelectorModal.tsx:11,19`,
`useTemplatePdfWorkflow.ts:3,19` and `templateModules.ts:6,8,21`. None switches over every value, and none
uses `Record<PdfTemplateScope, …>`. Every scope comparison is a plain `===`: `TemplateSelectorModal.tsx:62`,
`PdfTemplateManagerModal.tsx:65` and `staffPdfService.ts:197`.

**Gate result: proceed.** Nothing in (b)–(d) needs a change outside the pre-approved kind, and (e) and (f) turned up nothing unplanned.

---

## 3. Files changed

All are in the allowed list. `find -newer` the baseline run lists exactly these 15 files.

| File | What changed (lines after the change) |
|---|---|
| `src/modules/pdf-template-builder/types.ts` | `:571-580` `PdfTemplateScope` adds `'calibrationDataRecords'`; `:645-648`, `:664-666` doc comments on `CertificateLayout` / `CertificateLayoutEvent` (they also describe the data-record lock; no new fields); `:685-693` the four layout collection names, exported |
| `src/modules/pdf-template-builder/templateModules.ts` | `:8-11` `TemplateModuleScope` adds it; `:13` and `:24`/`:29` "four" → "five"; `:19` the fifth module, last: `{ value: 'calibrationDataRecords', label: 'Calibration data record (Record)' }` |
| `src/services/certificateLayoutService.ts` | header `:14-18`; `:25-34` imports the names from types.ts; `:36-63` `LayoutLockSettings`, `CERTIFICATE_LAYOUT_LOCK` (50G2's values) and `DATA_RECORD_LAYOUT_LOCK`; `:67-91` the class holds its settings; refs, the never-saved check and the five messages read them; `:210-213` `certificateLayoutService = new …(CERTIFICATE_LAYOUT_LOCK)`, new `dataRecordLayoutService` |
| `src/services/recordTemplatePrintService.ts` | header `:23-27`; `:51-60` `DATA_RECORD_WATERMARK_BY_STATUS` and `RecordPdfDocument`; `:142` option `document?`; `:152-153` map chosen by document. The certificate map, `assertPrintable` and `validateTemplate` are unchanged |
| `src/hooks/useTemplatePdfWorkflow.ts` | `:7` type import; `:20-21` param `document?`; `:24` destructured as `recordDocument` (see §9.3); `:64-68` record mode passes `{ continueWithNA, document }` only when given, else `{ continueWithNA }` exactly as before; `:92` deps |
| `src/components/TemplateBasedRecordPdfGenerator.tsx` | header `:20-24`; `:34` imports both locks; `:46-90` `DOCUMENT_TEXT`, one table of every text, scope and file name per document (the certificate's values are the old literals); `:124-125` prop; `:133-138` default 'certificate', `layoutService` picked once; `:150-152` `isFinal` adds reviewed for the data record only; `:165-170` hook gets scope and document; every lock call goes through `layoutService`; every listed text and the `data-testid` read `text.*` |
| `src/pages/RecordEntryPage.tsx` | `:1678-1679` comment; `:1681-1708` the existing certificate generator, unchanged, then the data-record generator (same `getDraft`, same button classes, "Preview Data Record (Draft)" / "Print Data Record"). The voided branch (one span) is unchanged |
| `src/services/pdfTemplateService.ts` | `:22-29` imports both events names from types.ts (the local constant is gone); `:33-34` comment; `:326` doc line; `:331-341` two more queries on `dataRecordLayoutEvents`, same `RESET_REFUSED_USED` |
| `firestore.rules` | two new blocks, `:502-528`, directly after `recordNumberCounters`. Full diff in §4 |
| `src/modules/pdf-template-builder/__tests__/templateModules.test.ts` | `:15-16`, `:25-26`: pre-approved lines (§7) |
| `src/components/__tests__/PdfTemplateBuilderModal.phase48f.test.tsx` | `:104-105`: pre-approved line |
| `src/components/__tests__/PdfTemplateManagerModal.phase48f.test.tsx` | `:80-81`: pre-approved line |
| `src/services/__tests__/phase54bDataRecordLayout.test.ts` | new |
| `src/services/__tests__/firestoreRulesDataRecordLayouts.phase54b.test.ts` | new |
| `src/components/__tests__/phase54bDataRecordScreens.test.tsx` | new |

All edited files kept LF line endings (0 CR bytes before and after).

---

## 4. firestore.rules — the full diff

Diffed against a copy taken this session before any edit. `git diff` also shows earlier uncommitted phases: 50G1, 50G2 and 48G.

```diff
@@ -499,6 +499,34 @@
       allow write: if request.auth != null;
     }
 
+    // Data record layout lock (Phase 54B) — one document per record, id = recordId: the
+    // PDF template + version every print of that record's data record uses. The same rules
+    // as certificateLayouts, except that the data record is final from Reviewed on (it is
+    // signed by the Reviewer). Created by whoever first prints a Reviewed/Approved/Superseded
+    // data record (as themselves); changed by an Admin only; never deleted.
+    match /dataRecordLayouts/{recordId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      allow read: if request.auth != null;
+      allow create: if request.auth != null && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid && get(/databases/$(database)/documents/records/$(recordId)).data.status in ['reviewed', 'approved', 'superseded'];
+      allow update: if request.auth != null && callerRole() == 'admin' && request.resource.data.recordId == recordId && request.resource.data.setByUid == request.auth.uid;
+      allow delete: if false;
+    }
+
+    // Data record layout history (Phase 54B) — one immutable line per lock or change, each
+    // carrying its templateId (the version reset also refuses a template named here).
+    // A 'changed' line is Admin only. Never updated, never deleted.
+    match /dataRecordLayoutEvents/{eventId} {
+      function callerRole() {
+        return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
+      }
+      allow read: if request.auth != null;
+      allow create: if request.auth != null && request.resource.data.byUid == request.auth.uid && get(/databases/$(database)/documents/records/$(request.resource.data.recordId)).data.status in ['reviewed', 'approved', 'superseded'] && (request.resource.data.action == 'locked' || (request.resource.data.action == 'changed' && callerRole() == 'admin'));
+      allow update: if false;
+      allow delete: if false;
+    }
+
     // Manufacturer List collection - allow public read for autocomplete
     match /manufacturerList/{manufacturerId} {
       allow read: if true; // Public read for autocomplete
```

The block bodies were copied by a script from the certificate blocks in the file and changed only by the
status list. The new rules test checks this too (§6.2).

---

## 5. Tests and tsc

| | Files | Tests | tsc |
|---|---|---|---|
| Before | 215 | 3699 | 0 |
| After | **218** | **3748** (all passed) | **0** |

The +49 tests are 26 + 6 + 16 in the three new files, plus 1 new `it.each` row in `templateModules.test.ts`.

---

## 6. New tests (all green)

### 6.1 `src/services/__tests__/phase54bDataRecordLayout.test.ts`: 26 tests
- **Lock statuses.** Reviewed, approved and superseded each lock into `dataRecordLayouts` / `dataRecordLayoutEvents` (one lock, one event, exact contents), and `certificateLayout*` stays empty. Draft, committed and voided are refused with "Only a reviewed, approved or superseded data record is locked." and nothing is written.
- **Reviewed record.** The data record locks; the certificate is still refused with its unchanged message.
- **Separation.** A certificate lock writes nothing to `dataRecordLayout*`. One Approved record holds both locks, each to its own template. A second data-record lock call returns the data-record lock, and the store stays byte-identical.
- **Never-saved template.** Refused: "…cannot be used for a data record."
- **Admin change (as 50G2).** The lock moves and one `changed` event is written with from/to; the locked event is untouched. The same template and version is refused: 'This data record already uses "Same" Version 2.' With no data-record lock yet (even though the certificate has one), it is refused: "This data record has no locked layout yet. Print it first." A missing locked version gives the data-record message. The locked version resolves to its own content.
- **Watermark.** For the data record: draft and committed get DRAFT on both pages, superseded gets the superseded stamp, reviewed and approved get none. The certificate, whether named or omitted, still stamps a reviewed record DRAFT, and approved stays clean. A voided record is refused for the data record and nothing is rendered.
- **Version reset.** Refused (store byte-identical) when only a `dataRecordLayoutEvents` line names the template, as either `templateId` or `fromTemplateId`. A real data-record lock blocks the reset; a template with no lock still resets.

### 6.2 `src/services/__tests__/firestoreRulesDataRecordLayouts.phase54b.test.ts`: 6 tests
The two blocks appear once each, directly after `recordNumberCounters`, with only comments between and the same indentation.
`callerRole()` matches the records block character for character. Every status list is exactly
`['reviewed', 'approved', 'superseded']`. Each allow line equals the certificate line with only that list
changed. The whole block body, minus header and comments, equals the certificate body with only the list changed.

### 6.3 `src/components/__tests__/phase54bDataRecordScreens.test.tsx`: 16 tests
Uses the **real** RecordEntryPage (fake Firestore, records taken to each status through the real services), the real generator ×2 and the real TemplateSelectorModal.
- **Page, by status.**
  - Draft: "Preview Data Record (Draft)" sits after the certificate button with the same classes, and there is no "Print…".
  - Committed, reviewed and approved: one "Print Data Record" and one "Print Certificate".
  - Superseded: "Print Data Record" shows. The item route never opens a superseded record, so this test hands the stored record to the page with a spy on `resolveRecordForItem`.
  - Voided (through the page's Void flow): neither data record button, one grey line.
  - Reviewed: the data-record lock is read at once and the certificate lock is never read.
- **Pickers.** The data-record picker shows "Showing Calibration data record (Record) templates…" and lists exactly the two data-record templates plus Global and blank-scope. The certificate picker lists the certificate, Global and blank-scope templates, and never a data-record template.
- **Reviewed first print.** Picker → PDF (`{ continueWithNA: false, document: 'dataRecord' }`) → data-record lock. The preview stays hidden while "Locking data record layout…" shows, and opens only after the lock resolves. Then the line "Data record layout: Force data record · Version 2" appears (`data-record-layout`). No certificate lock function is ever called.
- **Second print.** No picker and no template list read; `resolveLockedTemplate(LOCK)` is called; no lock call.
- **Someone else locked first.** "This data record was just locked to … Press Print Data Record again."
- **Change layout.** Not shown to a non-Admin. For an Admin it opens the data-record picker; the confirm text says "this data record"; `changeLayout` is called on the data-record lock only.
- **Download names.** `R-001-data-record.pdf`, and for a draft `rec-1-draft-data-record.pdf`.
- **Draft preview.** The amber box reads "Draft preview — not the reviewed data record." and lists the issues.
- **Certificate with `document` omitted, on a reviewed record.** No lock is read. The call options are exactly `{ continueWithNA: false }` as before. The iframe title is "Record Certificate Preview" and "Change Template" shows.

---

## 7. Mutation check (three new files, 48 tests)

| Broken | New tests failing | Restored |
|---|---|---|
| Service status list `['reviewed','approved','superseded']` → `['approved','superseded']` | **6** | cmp identical |
| Rules data-record `create` status list → `['approved', 'superseded']` | **3** | cmp identical |
| Generator `isFinal`, data record: `reviewed` → `approved` | **5** | cmp identical |
| Data-record watermark map gains `reviewed: 'DRAFT'` | **1** | cmp identical |

Each file was copied, mutated, tested, copied back, and `cmp`-checked against the copy taken before the
mutations. The full suite (218 / 3748) ran after all four restores.

---

## 8. Existing tests changed (all of the pre-approved kind)

Each added line carries the comment `// Phase 54B (owner pre-approval 2026-10-20)`. No assertion lost or changed meaning.

| File | Added | Why it is the pre-approved kind |
|---|---|---|
| `templateModules.test.ts:15-16` | `{ value: 'calibrationDataRecords', label: 'Calibration data record (Record)' }` in the `toEqual` list | the module list gains the new module's line |
| `templateModules.test.ts:25-26` | `['calibrationDataRecords', 'Calibration data record (Record)']` in the `it.each` | the same list, the same line, inside the prompt's named range `:9-22` |
| `PdfTemplateBuilderModal.phase48f.test.tsx:104-105` | `'Calibration data record (Record)'` | the "Used for" options list gains the new module's line |
| `PdfTemplateManagerModal.phase48f.test.tsx:80-81` | `'Calibration data record (Record)'` before `'Not assigned'` | the "Show" options list gains the new module's line |

Not changed: `PdfTemplateManagerModal.phase48f.test.tsx:94` (it counts templates), and the **title** of
`templateModules.test.ts:9`, which still reads "lists the four modules in order with their labels". A
title change is not the pre-approved kind, so it is left for the owner (§10).

These three test files are untracked in git (Phase 48F work was never committed), so `git diff` does not show them.

---

## 9. What the prompt got wrong or left incomplete

1. **The refusal message can't just swap one word.** Task 3 makes the class configurable by "the document word". Swapping the word alone would make the data record say "Only an approved or superseded data record is locked.", which is false because Reviewed locks too. So the status phrase is a separate setting (`finalStatusesText`). The data record says "Only **a reviewed, approved or superseded** data record is locked." The certificate text is unchanged and pinned by 50G2 `:147`.
2. **Exporting the names from the service would create an import cycle.** Task 3 says "Export the events collection names so pdfTemplateService does not repeat the string." If they came from `certificateLayoutService`, the two services would import each other. The existing comment at `pdfTemplateService.ts:31` says it avoids exactly that. The four names are exported from `types.ts` instead, which has no runtime imports and is never mocked by any test. Both services import them from there.
3. **A hook parameter would hide the browser's `document`.** Task 4's option is called `document`. Destructured inside `useTemplatePdfWorkflow`, it would shadow `document.createElement` / `document.body` in `downloadPreview` and break every Download. The public parameter is still `document`; inside the hook it is renamed `recordDocument`.
4. **The generator must reach the data-record lock lazily** (§2d). The 50G2 screens test mocks the lock module with the certificate singleton only. Building both services into one module-level map would make that test fail. The generator picks one service per render and touches only that one.
5. **Small anchor errors** (§2a): the voided span is at `:1693`, the SHA test at `:101-104`, and Reviewed→Voided at `:435-447`.
6. **The record page never shows a superseded record.** `resolveRecordForItem` skips superseded records (`calibrationRecordService.ts:1411`). The superseded case is tested by handing the page the stored record (§6.3). The owner screen check below therefore can't reach a superseded record through the Job either.
7. **The version-reset refusal still says "certificate".** When a data-record lock blocks the reset, the message is still "This template has been used for a certificate…". The prompt asked for the same message, so it is unchanged; wording is the owner's call (§10).

---

## 9A. Housekeeping
The `docs/` root holds only `FORMULA_REFERENCE.md` (a live reference), `PHASE_54B_PROMPT_DATA_RECORD_PDF.md`
(this phase, not yet closed) and `PHASE_54_STATUS.md` (live). No closed phase file was left there, so
nothing was moved. `docs/PHASE_54_STATUS.md` has the 54B row filled in, the 54A carry-over closed by owner
decision 6, and a carry-over list for 54C.

---

## 10. Open points for the owner
- **Deploy firestore.rules before or with hosting.** Without the new rules, every first print of a Reviewed, Approved or Superseded data record fails ("The data record layout could not be locked…"): the new collections are default-deny.
- `templateModules.test.ts:9` title still says "four modules". Rename it to "five"? It is a title-only change.
- The reset message for a data-record lock says "used for a certificate". Keep it, or reword it (e.g. "…used for a certificate or data record…")? Changing it would also change the 50G3 tests' pinned text.
- The Admin "Change layout" picker for the data record, like the certificate's, has no Create New.
- The 54A carry-over ("Recorded by" for records committed before 54A) is closed by owner decision 6: no special handling.

---

## 11. การตรวจบนหน้าจอโดยเจ้าของ (หลัง deploy hosting **และ** firestore.rules)

> ต้อง deploy firestore.rules ก่อนหรือพร้อมกับ hosting ถ้า deploy แค่ hosting การพิมพ์ Data Record ครั้งแรกของ record ที่ Reviewed/Approved จะขึ้นข้อความสีแดงว่า "The data record layout could not be locked…"

1. ไปที่ **PDF Templates** → สร้าง template ทดสอบ แล้วเลือก "Used for" เป็น **"Calibration data record (Record)"** → บันทึก
   - ใน "Show" ของหน้ารายการ template ต้องมีตัวเลือก "Calibration data record (Record)" ต่อจาก "Calibration certificate (Record)"
2. เปิด record ที่เป็น **Draft** → ต้องเห็นปุ่ม **"Preview Data Record (Draft)"** ถัดจาก "Preview Certificate (Draft)"
   - กดแล้ว รายการ template ต้องขึ้นหัวว่า "Showing Calibration data record (Record) templates…" และ **ไม่มี** template ของใบรับรอง (certificate)
   - เลือก template ทดสอบ → PDF ต้องมีคำว่า **DRAFT** ทุกหน้า และกล่องสีเหลืองขึ้นว่า "Draft preview — not the reviewed data record."
3. กด **"Preview Certificate (Draft)"** บน record เดียวกัน → รายการ template ต้อง **ไม่มี** template ทดสอบตัวนี้
4. record ที่เป็น **Committed** → ปุ่ม **"Print Data Record"** → PDF ต้องมีคำว่า **DRAFT** และยังมีปุ่ม "Change Template"
5. record ที่เป็น **Reviewed**:
   - กด "Print Data Record" ครั้งแรก → ต้องให้เลือก template → PDF ต้อง **ไม่มีลายน้ำ**
   - ปิดหน้าต่าง แล้วกดอีกครั้ง → **ไม่ต้องเลือก template อีก** และใต้ปุ่มต้องมีบรรทัด "Data record layout: … · Version …" และ "Locked: …"
   - ถ้าเข้าเป็น Admin ต้องเห็นลิงก์ **"Change layout"** ส่วนผู้ใช้ที่ไม่ใช่ Admin ต้องไม่เห็น
6. บน record Reviewed เดียวกัน กด **"Print Certificate"** → ต้องทำงานเหมือนเดิม คือมีคำว่า **DRAFT** (จนกว่าจะ Approved) และ **ไม่มี** บรรทัด "Certificate layout" (ใบรับรองยังไม่ถูกล็อก)
7. record ที่ **Approved** → "Print Data Record" ใช้ layout ที่ล็อกไว้ตอน Reviewed (ไม่มีลายน้ำ) ส่วน "Print Certificate" ล็อกแยกของตัวเอง ทั้งสองบรรทัด layout ต้องแสดงแยกกัน
8. record ที่ **Voided** → ต้อง **ไม่มี** ทั้งปุ่ม Certificate และปุ่ม Data Record มีแค่ข้อความสีเทา "A voided record cannot be printed."
9. (Admin) ใน PDF Templates ลอง **Reset versions** ของ template data record ที่ถูกล็อกไปแล้ว → ต้องถูกปฏิเสธด้วยข้อความ "This template has been used for a certificate, so its versions cannot be reset. Use Duplicate instead."

หมายเหตุ: record ที่ Superseded เปิดจากหน้า Job ไม่ได้ (ระบบเปิดเฉพาะ record ปัจจุบัน) จึงตรวจบนหน้าจอไม่ได้ ส่วนนี้ test อัตโนมัติตรวจไว้แล้ว (§6.3)
