# Phase 52A — PDFs print the logo shown in Company settings: RESULT

Date: 2026-10-19. Branch `feature/trace-ui`. Nothing committed (the owner commits on their own timing).

## 1. Pre-work

| Check | Result |
|---|---|
| `git branch` | `feature/trace-ui` (as expected) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]` |
| `git status` | 327 lines before this phase (dirty tree from earlier phases, normal) |
| Dev server | PID 3124 `npm-cli.js run dev`; PID 15816 `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"` |
| Other node processes | `@modelcontextprotocol/server-pdf --stdio` (PIDs 22568, 24524, 16748, 7812, 22212, 13484, 28592), from `C:\Users\seela\AppData\Local\npm-cache\_npx\...`. These are a Claude tool, not the app. |
| `LIMS-New-Backup` | The folder exists inside the project. No process runs from it. |

Work was done only in `C:\Users\seela\Desktop\LIMS-New`.

Baseline before any change: `npm test` **212 files / 3663 tests passed**. `npx tsc --noEmit` **exit 0**.

## 2. Task 1 gate (the answers, with file:line)

The gate **stopped** on two of its conditions (a and c below). The owner then ruled (2026-10-19):
- **Job PDFs: Option A.** `prepareJobDataForPdf` downloads the logo and passes it into `prepareJobData` as a new argument.
- **Staff:** accepted. A failed download prints the placeholder with no dialog.
- **Download logic:** copy it and add an `res.ok` check and an image-type check.

### a. The four logo lines, and whether they can wait for a download

| # | PDF kind | Line before the change | Inside an async function its callers already await? |
|---|---|---|---|
| 1 | Certificates | `recordTemplatePrintService.ts:106` `logo: companyInfo?.logoBase64 \|\| ''` | Yes. It is in `async prepareRecordDataContext` (:69), which `validateTemplate` (:119) and `generatePdfBlob` (:130) await. |
| 2 | Job PDFs | `pdfTemplateRenderer.ts:3498` `logo: companyInfo?.logoBase64 \|\| ''` | **No.** It is in `private prepareJobData(...)` (:3443), which is **synchronous**. Its one caller is `async prepareJobDataForPdf` (:2090, call at :2099). That caller had to change, which is a gate stop. Owner ruling: Option A. |
| 3 | Staff | `staffPdfService.ts:106` `logo: companyInfo?.logoBase64 ?? ''` (uses `??`, not `\|\|`) | Yes. It is in `async buildDataContext` (:70), which `validateTemplate` (:121) and `generatePdfBlob` (:132) await. |
| 4 | Document index | `documentsTemplatePrintService.ts:49` `logo: companyInfo?.logoBase64 \|\| ''` | Yes. It is in `async prepareDocumentsDataContext` (:11), which `validateTemplate` (:69) and `generatePdfBlob` (:77) await. |

### b. `loadLogoBase64` (`equipmentExportService.ts:54-66`)
- It is **not exported**, so its logic was copied into `companyLogo.ts`.
- On success it returns `FileReader.readAsDataURL(blob)`, which is a data URL of whatever type the server sent. Nothing limits it to image types.
- On failure it returns `null` only when `fetch` throws (a network or CORS error). **It does not check `res.ok`.** A 403 or 404 counts as success and returns the error page as a data URL. Copied as it is, a 404 would give a non-empty `company.logo`, and the missing-data dialog would not open. The new file adds an `res.ok` check and an `image/*` check (owner ruling).
- It does not fall back to `logoBase64` by itself. Its callers (:219, :450, :562) only call it when `logoUrl` is set.

### c. Does an empty `company.logo` open the missing-data dialog?
The check itself is shared by all four kinds. `pdfDataResolver.validateTemplate` lists any element whose data source resolves empty (`pdfDataResolver.ts:576-598`). The legacy key `company.logoBase64` is mapped to `company.logo` (:94-96). Whether a dialog opens depends on whether the screen calls validation first:

| PDF kind | Dialog? | Where |
|---|---|---|
| Certificates | Yes | `TemplateBasedRecordPdfGenerator.tsx:103` → `useTemplatePdfWorkflow.ts:95-97` validate, then :110-113 open the dialog. Continue → :122-126 → grey "-" (`pdfTemplateRenderer.ts:1020-1029`, label `'-'` at :96). |
| Job PDFs | Yes | `JobModal` → `TemplateBasedPdfPreviewModal.tsx:230-248` and :314-328 validate `prepareJobDataForPdf` output, then `setShowMissingDataWarning(true)`. Also `useTemplatePdfWorkflow.ts:99-101` in job mode. |
| Document index | Yes | `TemplateBasedDocumentsPdfGenerator.tsx:24` (`mode: 'documents'`) → `useTemplatePdfWorkflow.ts:89-93`, :110-113. Dialog rendered at :62-63. |
| Staff | **No** | `StaffPage.tsx:674` calls `staffPdfService.generatePdfBlob` directly. It never validates, and `continueWithNA` defaults to `true` (`staffPdfService.ts:137`). A failed download prints the grey "-" with no warning. That is a gate stop. Owner ruling: accepted. |

### d. Existing tests that build company info for these paths
None of them sets `logoUrl`, so with the new reader none of them downloads anything. No existing test changed.
- `recordTemplatePrintService.test.ts:36-37`, `:147`: `getCompanyInfo` resolves `null`.
- `documentsTemplatePrintService.test.ts:37-45`: `{ companyName, logoBase64: '' }`.
- `pdfTemplateRenderer*.test.ts`, the `phase50*` render tests, `phase51RecordTableColumns.test.ts:20-21`, `phase50h2*.test.ts`: `{ companyName: 'Test Co' }`.
- `phase50fVoidedNoPrint.test.ts:45-46`, `:121`: `null`.
- `TemplateBasedPdfPreviewModal*.test.tsx` and `useTemplatePdfWorkflow.test.tsx` mock `prepareJobDataForPdf` entirely.
- There is no unit test for `staffPdfService`. `phase50g1PdfTemplateArchive.test.tsx` only names it.

## 3. What changed

**New `src/services/companyLogo.ts`.** `resolveCompanyLogo(company)` returns a `Promise<string>` and never throws:
- `logoUrl` set and downloaded → the image as a data URL.
- `logoUrl` set but the download fails → `''` plus a `console.warn` ("[PDF] Company logo could not be downloaded…"). It **never** returns `logoBase64` in this case. A download fails on any of these:
  - a network or CORS error
  - an HTTP status that is not 2xx
  - a body whose type is not `image/*`
  - a read error
- No `logoUrl` → `logoBase64`, or `''`.
- No caching. Every print downloads again.

**The four print paths.** Only the logo value changed, plus one import line in each file:

| File | Lines now |
|---|---|
| `recordTemplatePrintService.ts` | :31 import; :107 `logo: await resolveCompanyLogo(companyInfo)` |
| `pdfTemplateRenderer.ts` | :39 import; :2100-2103 `prepareJobDataForPdf` resolves `logo` and passes it; :3447 `prepareJobData(..., logo: string)`; :3502 `logo,` |
| `staffPdfService.ts` | :22 import; :107 `logo: await resolveCompanyLogo(companyInfo)` |
| `documentsTemplatePrintService.ts` | :7 import; :50 `logo: await resolveCompanyLogo(companyInfo)` |

I diffed each file against a copy saved just before editing. Only the lines above differ.

**Files changed (exactly the allowed set):**
- `src/services/companyLogo.ts` (new)
- the four print files above
- `src/services/__tests__/phase52aCompanyLogo.test.ts` (new)
- this RESULT

Not touched:
- `equipmentExportService.ts`, `companyInfoService.ts`, `CompanyInfoSettingsModal.tsx`
- any existing test, Firestore data, template, or element size
- `logoBase64` is not written anywhere
- `PHASE_52_STATUS.md` (not on the allowed list, so the planner should update it)

## 4. Tests

New file `src/services/__tests__/phase52aCompanyLogo.test.ts` has 13 tests, all passing. The download is a stubbed `fetch`.

| # | Test |
|---|---|
| 1 | `logoUrl` downloads → the new data URL; `logoBase64` is ignored |
| 2 | `logoUrl` fails → `''`, never `logoBase64`, with one warning. Run three times: network error, HTTP 404, 200 with `text/html`. |
| 3 | No `logoUrl` (missing or `''`) → `logoBase64`, and no download happens |
| 4 | Neither field, or a `null`/`undefined` company → `''`, and no download happens |
| 5 | Each path gets the new logo:<br>• certificate, Staff and Document index: the context handed to `renderTemplateWithContext` has the new logo<br>• Job: `prepareJobDataForPdf().company.logo` is the new logo<br>• Job: a real `renderTemplate` calls `addImage` with it |
| 6 | Certificate with a failed download:<br>• `validateTemplate` lists exactly `company.logo` as missing (the dialog trigger)<br>• Continue (`continueWithNA`) draws "-" and never draws an image |

| | Before | After |
|---|---|---|
| `npm test` | 212 files / 3663 tests passed | **213 files / 3676 tests passed** (+1 file, +13 tests) |
| `npx tsc --noEmit` | exit 0 | **exit 0** |

## 5. What in the prompt turned out wrong or incomplete
1. **Job PDFs could not wait at the logo line.** `pdfTemplateRenderer.ts:3498` is inside the synchronous `prepareJobData`. The prompt assumed all four lines were in async code. Owner ruling: Option A.
2. **Staff PDFs never open the missing-data dialog** (§2c). The prompt's decision ("the existing missing-data dialog opens") holds for three of the four kinds. Owner ruling: accepted.
3. **`loadLogoBase64` treats an HTTP error as a successful download** (§2b). It is also not exported. Copying it unchanged would have broken the decision "download fails → empty". Fixed in the new file only. `equipmentExportService.ts` still has the gap, which is outside this phase.
4. Small things:
   - `saveCompanyInfoWithLogo` is at `companyInfoService.ts:161-186`, not :161-183.
   - The Staff line used `??`, not `||`.
   - All other cited lines matched.

Not verified (no browser check was possible here):
- **CORS on the Storage bucket.** The download is a browser `fetch` to `firebasestorage.googleapis.com`. The Equipment exports use the same kind of fetch. If those show the new logo, CORS is fine. If CORS blocks it, every template PDF will show the missing-data dialog with `company.logo`. The console will show the Phase 52A warning.
- **The real logo's content type.** It must be served as `image/*`. `uploadBytes` with a `File` normally stores the file's type. An SVG logo would download, but jsPDF cannot draw SVG.

Other notes:
- **Two downloads per print.** Certificates, Document index and Job PDFs validate first and then render, and both steps build the context. No cache was allowed in this phase.
- **Job preview validation cache.** In `TemplateBasedPdfPreviewModal.tsx:302-312` the Job preview may reuse a cached validation result. Rendering still downloads again.

## 6. Owner screen check (dev server, `C:\Users\seela\Desktop\LIMS-New`)
1. Print any Job PDF.
2. Open the DRAFT preview of a Force certificate.
3. Both should show the **new** logo (the mark + "SCS · INSTRUMENTS" + the Thai name), kept to its shape. It may look small in its box. That is expected and belongs to Phase 52B.
4. If the missing-data dialog lists `company.logo` instead, the download failed. Open the browser console (F12) and look for "[PDF] Company logo could not be downloaded" and the reason after it. Send that line to the planner.
5. Optional: print a Staff PDF and the Document index. They should also show the new logo.
