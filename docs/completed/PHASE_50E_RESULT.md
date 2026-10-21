# Phase 50E — Reference Standards table and signature blocks: result

Built 2026-10-16 on branch `feature/trace-ui`, in `C:\Users\seela\Desktop\LIMS-New`. Nothing committed,
nothing pushed, no cloud copy touched (as instructed).

Two owner rulings were needed mid-phase, both because an EXISTING test stood in the way of an owner
decision. They are recorded in §3; nothing else in the prompt changed.

---

## 1. Mandatory pre-work (CLAUDE.md RULE 3/4/8)

```
git branch        → * feature/trace-ui   (also: feature/analysis-module, feature/calculation-trace,
                     feature/ci-test-gate, feature/data-recorder, master,
                     recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]      ← the ONLY worktree
git status        → 262 entries, modified + untracked (expected: the owner commits on his own timing)
```

Node processes (full command lines, `Get-CimInstance Win32_Process -Filter "Name='node.exe'"`):

| PID | Command line |
|---|---|
| 10492, 21544, 19960 | `C:\Program Files\nodejs\node.exe C:\Program Files\nodejs\node_modules\npm\bin\npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` |
| 6528, 8844, 33876 | `node C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio` |

All six are the editor's PDF MCP server from the npm cache. **No dev server is running**, nothing runs from
the project folder, and nothing runs from `LIMS-New-Backup`. No process is listening on 5173.

Baseline (confirmed, matches the prompt): `npm test` **184 files / 3387 tests, all passing**; `npx tsc
--noEmit` **exit 0**.

---

## 2. Task 1 — the gate

### 2a. Every place in `src/` (tests excluded) that switches or maps over PDF element types

Found with `grep -rn "'record-table'" src --include=*.ts --include=*.tsx` plus every `assertNever`, then
read one by one. Line numbers are as found BEFORE this phase's edits.

| File:line (before) | What it does | `'standards-table'` entry? |
|---|---|---|
| `modules/pdf-template-builder/types.ts:20` | the `PdfElementType` union | **yes** — added (now :21) |
| `modules/pdf-template-builder/types.ts:362` | `RecordTableElement` interface (per-type interfaces) | **yes** — new `StandardsTableElement` (now :446-467) |
| `modules/pdf-template-builder/models/PdfElement.ts:244` + `assertNever` :269 | `createPdfElement` switch | **yes** — new case (now :267-280) |
| `modules/pdf-template-builder/models/PdfElement.ts:405` + `assertNever` :414 | `getElementLabel` switch | **yes** — new case (now :427-430) |
| `services/pdfTemplateRenderer.ts:690` + `assertNever` :696 | `renderElement` switch | **yes** — new case (now :695-697) |
| `services/pdfTemplateRenderer.ts:350` | `getPaginationMode` — which types default to `'dynamic'` | **no, deliberately**: the element is fixed-size and never splits (prompt, Task 4 last line), so it must keep the `'static'` default |
| `services/pdfTemplateRenderer.ts:432` | `buildElementSlicePlansForTemplatePage` — plans per dynamic type | **no**: only dynamic elements are planned |
| `services/pdfTemplateRenderer.ts:594` | `renderElementInSubPageContext` — per dynamic type | **no**: a static element goes through `renderElement`, which has the new case |
| `components/PdfTemplateBuilderModal.tsx:1208` | the Layers row's type icon | **yes** — added (same line); it gets the table icon |
| `modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:35` | `getEffectivePaginationMode`, mirroring the renderer | **no, deliberately**: mirrors the renderer, where it stays `'static'` |
| `modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:417, :675` | `recorderTemplateId` of a record table (for the picker) | **no**: record-table only, no equivalent field |
| `modules/pdf-template-builder/components/ElementPropertiesPanel.tsx:1592` | the per-type Properties branches | **yes** — new branch (now :2455-2531) |
| `modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx:93` | `canvasBounds`' `isTable` default size | **yes** (now :133-138, with its own 112 pt height) |
| `modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx:705, :708` | display width/height defaults | **yes** (now :748, :751) |
| `modules/pdf-template-builder/addPanelCatalog.ts:174-181` | the Add panel's "Calibration Record" category | **yes** — new item (now :209) |
| `services/templateIdRename.ts:543` | `rewriteRecordTableElement` — early `return` for any other type | **no**: the element has no section/column key lists to rename |

### 2b. The probe — PASSES

New test, kept: `src/services/pdf-renderers/__tests__/phase50eSignatureProbe.test.ts` (3 tests). Through a
FULL one-page record render (`renderTemplateWithContext` with a context shaped as
`prepareRecordDataContext` returns):

- an image element with data key `record.approverSignature` → `jsPDF.addImage` called **with that
  signature's own `signatureData`** data URL, scaled into the 120 × 40 pt box keeping its aspect ratio;
- a text element keyed `record.approverSignature.signedDate` → prints **`15/10/2026`** (DD/MM/YYYY);
- a text element keyed `…signerName` → prints the name as stored, nothing added.

One thing the prompt did not anticipate: the renderer measures a signature image through `new Image()`
(`pdfTemplateRenderer.ts:3600`), a browser-only API. In the test environment that rejects inside the
renderer's own `try`, which swallows the draw. The probe therefore stubs `Image` (as it stubs `fetch` and
`jsPDF`). In a browser the API is real, so this is test scaffolding, not a workaround — but it is the
reason no earlier test ever covered this path.

### 2c. Existing tests that sign with no `signerPosition` — the service guard was NOT added

Every call below passes a signature object without `signerPosition`, so a service-side guard refusing a
blank one would fail them. Per the prompt, the service is **unchanged** and the guard lives on the screen
only:

| File | Lines |
|---|---|
| `src/services/__tests__/calibrationRecordService.test.ts` | 381, 600, 612, 618, 620, 631, 1217-1224 |
| `src/services/__tests__/phase50d2CertificateText.test.ts` | 760 (helper), 764, 770, 816, 825, 847 |
| `src/services/__tests__/phase50d3FreeRemark.test.ts` | 515 (helper), 563, 566 |
| `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx` | 272 |
| `src/modules/recorder/components/__tests__/RecordSignOffModal.test.tsx` | 42, 49, 61, 74 — renders the modal with no `signerPosition` prop, and asserts there is no text input in it. This is why the new prop is optional and shown as read-only text. |

So `reviewRecord` / `approveRecord` write whatever signature they are handed, exactly as before. **Only the
record page can refuse a blank Position.** A caller that is not the record page (none today) could still
write a signature without one; that is the planner's to decide.

---

## 3. The two owner rulings (what the prompt got wrong)

**R1 — Task 1c only checked the SERVICE; the screen guard breaks existing tests too.**
With the Review/Approve gate in place, 3 tests in `src/pages/__tests__/phase50d2CertificateTextScreens.test.tsx`
failed, all because its mocked user `CURRENT_USER` has no `position`:

- `:341` the Approve tooltip is asserted to be exactly the certificate-text refusal;
- `:353-355` the tooltip and the full list of `<p>` lines under the button;
- `:362` "no marker: Approve is **enabled**".

No implementation avoids this: the owner decision is that a blank Position disables the button, and that
test asserts the button is enabled for a user with no Position. Reported with the failing output.
**Owner ruling (2026-10-16): add `position: 'Metrologist'` to that file's `CURRENT_USER`** — one fixture
line, no assertion changed. All 11 tests in the file pass again.

**R2 — an existing test asserts the Add panel's "Calibration Record" category exhaustively.**
`src/modules/pdf-template-builder/components/__tests__/phase50d2bCertificateTextControls.test.tsx:97`
asserted `record.items.map(i => i.name)` equals exactly `['Record Table', 'Certificate Text']`. Tasks 3 and
4 both add items to that category, so no implementation of them can leave it true. The test's own name is
"is listed in Calibration Record right after Record Table".
**Owner ruling (2026-10-16): keep the intent, drop the exhaustiveness** — the assertion now reads
`…map(i => i.name).slice(0, 2)`.

Those two lines are the ONLY edits to existing test files in this phase.

**Smaller prompt slips, fixed silently:**

- Task 5 says "3 lines in order … 4 empty lines". With six line rows, three standards leave **three** empty
  rows. The test asserts three.
- Task 3 says "eight items", Task 5 says "nine new items": eight signature items plus the Reference
  Standards item = nine. Both are right; nine items were added.
- Task 4 wanted the Add panel item as a `'basic'` type string. That would have broken a third existing
  assertion (`addPanelCatalog.test.ts:116-124` lists every `basic` item), so the item has its own kind
  (`'standardsTable'`) and hands the builder a ready element, exactly as the Certificate Text item does.
  No owner ruling needed — the behaviour is identical and no test changed.

**Every other stated fact in the prompt was verified true**, including: `DigitalSignature` at
`types/index.ts:185-189`; `reviewerSignature` :1420 / `approverSignature` :1424; `User.position` :53;
`signerDisplayName` :870, the gate reasons :875-876, the buttons :1603-1624, `handleReview` /
`handleApprove` :975-1000, the two modals :1673-1690; `RecordSignOffModal`'s `onConfirm` :75;
`reviewRecord` :1671 / `approveRecord` :1700 (`:1696` by its `async` line); `certificateStandardsList`
:140-156; the print context :63-106; `renderElement` :660-696; the image element's `DigitalSignature`
support :1035-1065; `MISSING_DATA_LABEL` :93; `validateTemplate` :517 and the 50D2B check :534-544;
`PdfElementType` :9-20; `assertNever` :269 / :414; the Add panel category :174-181. **`firestore.rules`
:379-407 restrict only WHICH keys may change (`affectedKeys().hasOnly([… 'reviewerSignature'])`), never the
signature's contents — no rules change was needed, and none was made.**

---

## 4. Every file touched

### Changed

| File | What changed |
|---|---|
| `src/types/index.ts` :190-197 | `DigitalSignature.signerPosition?: string`, with a doc comment saying it is the record sign-off flow's only (Job signatures do not set it) and that a record signed before 50E has none. CRLF preserved. |
| `src/modules/recorder/components/RecordSignOffModal.tsx` | New OPTIONAL `signerPosition` prop (:30-37), shown read-only under the name (:61-65, `data-testid="signer-position"`), and frozen into `onConfirm` trimmed — and only when non-blank, so no empty string is ever written (:89-98). |
| `src/pages/RecordEntryPage.tsx` :871-881, :1601-1614, :1639-1648, :1695, :1705 | `signerPosition` from `currentUser.position` (trimmed); `positionGateReason` when blank; Review and Approve disabled with that sentence in the tooltip and under the button (same shape as `reviewGateReason` / `certificateTextReason`); the position passed to both modals. |
| `src/services/pdfDataResolver.ts` :31-47, :571-575 | New exported `isRecordSignatureKey(key)` — the one helper for the not-yet-signed rule — and `validateTemplate` skips such keys. |
| `src/services/pdfTemplateRenderer.ts` :26, :33, :37, :695-697, :959-966, :1016-1024 | `StandardsTableElement` imported; `renderStandardsTable` wired into `renderElement`; the text and image paths print NOTHING for an unsigned record signature, never the `-` label, even with Continue. |
| `src/modules/pdf-template-builder/types.ts` :21, :446-467 | `'standards-table'` in `PdfElementType`; new `StandardsTableElement` (position/size + `fontSize`), documented as implicitly bound to `jobData.record`, fixed at 6 lines and never dynamic. |
| `src/modules/pdf-template-builder/models/PdfElement.ts` :25, :267-280, :427-430 | Factory case (500 × 112 pt, `fontSize` 9, `paginationMode: 'static'`) and label `📐 Reference Standards`. Both `assertNever` branches are satisfied. |
| `src/modules/pdf-template-builder/addPanelCatalog.ts` | Two new item kinds (`'recordSignature'`, `'standardsTable'`), the nine new items in "Calibration Record", and their payloads: image 120 × 40 pt keeping aspect, text items with the Certificate Text item's 300 × 20 pt / 10 pt. |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` :7, :2455-2531 | "Reference Standards Properties": X, Y, Width, Height, Font Size, and a line explaining that the height is shared by the seven rows. No data source, no columns, no pagination control. |
| `src/modules/pdf-template-builder/components/PdfTemplateBuilderCanvas.tsx` :8-13, :86-117, :133-138, :748-751, :780-787 | `StandardsTablePreview` — the header row and six empty rows — drawn inside the element's own box, which defaults to 500 × 112 pt. |
| `src/components/PdfTemplateBuilderModal.tsx` :1208 | The Layers row shows the table icon for it. |

### New

| File | What it is |
|---|---|
| `src/services/pdf-renderers/renderStandardsTable.ts` | The renderer. `certificateStandardsList(context.record)`; no record → draws nothing; header + 6 rows filling the element height equally; columns 28/20/18/16/18 %; thin black 0.5 pt borders; header bold; due date through the renderer's own DD/MM/YYYY formatter, absent → `-`; one line per cell, shrunk in 0.5 pt steps to a 6 pt floor and then clipped (`saveGraphicsState` + `clip` when the PDF supports it, otherwise drawn unclipped — never wrapped); every cell's font chosen from its real text via `helpers.applyContentFont` (Thai → Sarabun). More than 6 lines → `Error("This record lists <n> reference standards; the certificate has room for 6.")`. Exports `STANDARDS_TABLE_HEADERS`, `STANDARDS_TABLE_COLUMN_PERCENTS`, `STANDARDS_TABLE_LINE_COUNT`, `STANDARDS_TABLE_ROW_COUNT`, `standardsTableCells`, `tooManyStandardsMessage`. |

The "one small helper used by both `validateTemplate` and the renderer" (Task 3) went into
`pdfDataResolver.ts`, which both files already name, rather than a second new file.

### New tests (7 files, no existing test file renamed or deleted)

| File | Tests |
|---|---|
| `src/services/pdf-renderers/__tests__/phase50eSignatureProbe.test.ts` | 3 — the Task 1b gate probe |
| `src/services/pdf-renderers/__tests__/phase50eSignaturePrint.test.ts` | 9 — `isRecordSignatureKey`; unsigned prints nothing with and without Continue and is not listed; an ordinary missing key still prints `-` and is still listed; an old signature (no `signerPosition`) prints name + date with the position blank; a signed one prints the frozen position; reviewed-not-approved prints only the reviewer block |
| `src/services/pdf-renderers/__tests__/phase50eStandardsTable.test.ts` | 11 — the six rows' contents, order, `-` for blanks, DD/MM/YYYY, empty lines, the 7th-standard refusal, exactly 6 allowed, 7 × 5 cells of equal height, column percentages, no record → nothing, bold header, Thai → Sarabun, shrink-not-wrap |
| `src/services/pdf-renderers/__tests__/phase50eStandardsTableRender.test.ts` | 4 — through a FULL render: prints beside other text, 7 standards reject the render, a Job PDF draws nothing, never reported as missing data |
| `src/pages/__tests__/phase50eSignOffPosition.test.tsx` | 7 — on the real record page over the fake Firestore: blank Position disables Review (and a spaces-only Position counts as blank), disables Approve after the permission reason, both work with a Position; Review and Approve each freeze `signerPosition` onto their own signature and leave the other's alone |
| `src/modules/recorder/components/__tests__/phase50eSignOffModalPosition.test.tsx` | 4 — the modal shows the position read-only, freezes it trimmed, and writes no key at all when it is absent or blank |
| `src/modules/pdf-template-builder/__tests__/phase50eAddPanelItems.test.ts` | 5 — the nine items, their order, fresh ids, and exactly what each one builds |
| `src/modules/pdf-template-builder/components/__tests__/phase50eStandardsTableBuilder.test.tsx` | 7 — the canvas preview's header + 6 empty rows and its 500 × 112 box, the "Reference Standards" label and Layers name, and the Properties panel (position/size/font size, nothing else) |

---

## 5. Test counts and `tsc`

| | Before | After |
|---|---|---|
| `npm test` | 184 files / 3387 tests, all pass | **192 files / 3437 tests, all pass** (+8 files, +50 tests) |
| `npx tsc --noEmit` | 0 | 0 |

Existing tests edited: **two lines, both under owner rulings R1 and R2** (§3). Nothing else.

---

## 6. Open items

- **A blank Position is refused only on the record page.** `reviewRecord` / `approveRecord` still accept any
  signature (§2c): adding the guard there would fail 4 existing test files. If the planner wants the service
  to refuse it too, those fixtures need `signerPosition` first.
- **Clipping depends on the PDF object.** Text that still does not fit at the 6 pt floor is clipped only when
  the jsPDF instance exposes `saveGraphicsState` / `clip` / `discardPath` / `restoreGraphicsState` (real jsPDF
  does; a test double may not). Otherwise the line is drawn unclipped — it may visibly run past its column,
  but it is never wrapped.
- **No fill behind the header row.** The prompt said "thin borders, header bold" and nothing about a
  background, so none was added — unlike Record Table, whose header has a grey fill by default. If the
  certificate should match, say so in 50H.
- **All five columns are left-aligned** with 3 pt padding, vertically centred. The Excel's own alignment was
  not specified; 50H can set it.
- **The owner has not seen either feature on screen yet.** Two checks are open (see §7).
- **The date in a signature block** comes from the renderer's date path, which prints DD/MM/YYYY for a Date,
  a Firestore Timestamp or an exact ISO string. A record signed through the service stores a Timestamp —
  covered by the probe only as a JS `Date`; the real Firestore round-trip is part of the owner check.
- **A signature image is never reported as missing and never prints `-`** — including when a template is
  used for a Job PDF, where `record.*` cannot resolve at all. That is deliberate (the keys are specific to
  the two record signatures) but it means a mis-keyed signature element fails silently.
- Task 1a's two `getEffectivePaginationMode` / `getPaginationMode` sites keep the element static. If a future
  phase ever wants it to paginate, both must change together.
- **The Layers row of a signature element shows its raw data key** — "Record.reviewerSignature" for the
  image, "record.reviewerSignature.signerName" for the text parts — because `dataSourceDiscoveryService`
  has no `record.*` entries, so `layerDisplayName` falls through to `getElementLabel`. Cosmetic; the author
  can rename the layer. Same cause as the 48H `createdAt`/`updatedAt` keys having no Browse label.
- **`currentUser.position` is read once, at sign-in** (`AuthContext` → `userService.ensureUserDocument`).
  After an admin fills in a Position, that user must reload the app (or sign out and in) before Review and
  Approve stop being refused. Worth saying to technicians; no code change proposed.
- **Seeing a reviewer signature on a certificate needs two accounts**: `reviewBlockedReason` (and
  `firestore.rules`) still refuse a reviewer who created the record. Expected, pre-existing. The record
  page is also admin-only (`App.tsx:105` `<AdminRoute>`, `JobModal.tsx:2886` `isAdmin`, owner decision
  2026-10-08), so that second account must be an admin too — the owner used a second admin for the check.
- **A reference standard whose equation has no range prints "-" for Calibrated Range** (§7). Data, not
  code: fill the range in Equipment Control before issuing certificates. Carry to 50H.

---

## 7. Owner browser checks — BOTH PASSED (2026-10-16)

Checked on the dev server running from `C:\Users\seela\Desktop\LIMS-New` (port 5173), signed in as a real
account, on a test job. What the printed certificate showed:

- **Reference Standards table**: header row + the record's two standards + four empty lines.
  "Thermo-Hygrometer · -20 to 70 °C · SMART1704050462A · 04/12/2026 · -" (thermometer first, its range from
  Capacity, blank traceability as "-"), then "Standard Load Cell · - · 66841 · 16/12/2026 · NIMT".
  Due dates DD/MM/YYYY.
- **Both signature blocks**: signature image, name ("Test User"), **position ("Technician")** and
  **16/10/2026** — reviewer and approver, the same person in this test (allowed since 2026-08-19).
- The Add panel, the canvas preview, the Properties panel and the Position gate behaved as described in
  §4 (owner: "everything working fine").

**Found during the check, NOT a 50E defect:** the load cell's **Calibrated Range printed "-"**. That column
is `rangeMin`/`rangeMax` from the ConversionEquation frozen into the record at commit
(`certificateStandards.ts` `calibratedRange`, which prints "-" when either end is unknown), so the equation
on that equipment has no range set in Equipment Control. The thermometer's range came through because it
uses Capacity instead. **Fill the range on every real reference standard's equation before certificates are
issued** — otherwise an accredited certificate declares a standard with no range. Carry to 50H.

## 7a. The original check list (both done)

1. **PDF builder → Add → Calibration Record** shows, after Record Table and Certificate Text: Reference
   Standards, Reviewer Signature, Reviewer Name, Reviewer Position, Reviewer Signed Date, Approver
   Signature, Approver Name, Approver Position, Approver Signed Date. The Reference Standards element draws a
   header row and six empty rows on the canvas; its Properties show only position, size and font size; its
   Layers row reads "Reference Standards".
2. **A user whose Position is blank** (User Management) sees Review and Approve greyed with "Your Position is
   blank in User Management. Ask an admin to fill it in, then sign." After an admin fills Position, signing
   works and the record's DRAFT preview prints the reviewer's name, position and date, the signature image,
   and the Reference Standards table with the record's standards (thermometer first).
