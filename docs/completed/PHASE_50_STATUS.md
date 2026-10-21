# Phase 50 (Stage 3, certificate printing from records): status

Last updated: 2026-10-19 (50H3 closed: planner-verified + owner screen check). Branch feature/trace-ui, HEAD 53d04b2 plus uncommitted work (the
owner commits on his own timing). Owner decisions live in project memory
(`areas/recorder_force_settle`, `areas/pdf_module_settle`). Each phase's details are in its RESULT file.
Replaces `PHASE_49_STATUS.md` (Phase 49 is closed; its table is kept below).

## How to resume in a new chat
1. Open a new chat in the LIMS-New project. Attach the latest RESULT file (or say which phase).
2. Press "Add folder" → `C:\Users\seela\Desktop\LIMS-New`.
3. The planner reads this file, project memory, and the RESULT files in `docs/completed/`.

## Stage 3 owner decisions (2026-10-12)
- Layout follows the Excel **Report** sheet, except the items already ruled out (% of F_N, mean standard
  force, F′, least-squares line).
- The final certificate prints only when the record is **Approved**; before that a preview with a DRAFT
  watermark may be viewed.
- Signature area: **name + signature image** of the reviewer and of the approver.
- Fixed wording in English; Job data may contain Thai and must print correctly.

## Done — Phase 50 (files in docs/completed/)
| Phase | What it delivered |
|---|---|
| 50A | Read-only fit audit: a Force certificate cannot be printed from a record today. The record table reads `record.rows`, which is empty when a template has directions; report-block PDF elements (ADR-017 D9) were never built; no standards-list element; status gate differs from the owner's rule (draft refused, "UNAPPROVED…" wording, a voided record prints clean); PDF templates are hard-deleted and unversioned. Stored numbers are printed, not recomputed; display rounding matched Excel on all 186 golden values checked. Tests 169 files / 3086 before and after |
| 50B | A Record Table element prints ONE direction: new `directionId` on the element, rows/snapshots read through one helper `recordTableSource` shared by draw, measure and plan; absent or unchosen direction draws nothing; templates without directions unchanged. Record-table text now picks the font from the real text (Thai → Sarabun). PDF builder: "Direction" dropdown + amber note in Record Table Properties. Tests 171 / 3115 (+29), tsc 0 |
| 50C (+corr.) | Commit re-reads the Job item and freezes its certificate number, calibration date and method on the record (`contextSnapshot.item`; draft shows them too). A blank certificate number or calibration date on the Job item refuses commit ("Certificate number is blank on the Job item. Fill it in on the Job, then commit again."), keeps the draft, takes no number; also applies to revisions. Blank method commits as "". Old records read the new keys as "". First run stopped at its gate (old test fixtures had blank number/date); owner approved fixture-only edits F1/F2 (15 test files, listed line by line in the correction RESULT). Tests 172 / 3131 (+16), tsc 0. Planner verified the code 2026-10-12 |
| 50C2 | DRAFT-watermarked preview at every status before Approved, Draft included. A draft is evaluated on the fly by `buildDraftPreview` (shares `readCommitInputs` + `evaluateForCommit` with `commitRecord`; old suite passed unchanged after the lift-out), shows the Job item as it is now, writes nothing, takes no number. Amber box above the PDF lists what commit would refuse. Watermark "DRAFT" for draft/committed/reviewed; superseded unchanged; voided untouched. Button "Preview Certificate (Draft)"; draft downloads as `<id>-draft-preview.pdf` (owner kept). Owner rulings R1/R2 in the RESULT. Tests 173 / 3143, tsc 0. Owner-checked 2026-10-12 on a Force draft (Tension table, DRAFT, amber box, still draft with no number, one draft only) |
| 50D1 | A PDF page can print "Always" or "Only when <direction> was performed"; an element also "…was NOT performed" (End of Certificate on the Tension page). Hidden pages are dropped before pagination, so "Page x of y" counts printed pages only; data on hidden pages/elements is not reported missing; every page hidden → error "No page of this PDF template applies to this record." One helper `pdf-renderers/directionRule.ts`; the Job path (`renderTemplate`) is untouched (planner diffed it). Builder: "Print this page" in Page Settings, "Print this element" under every element, shown only when a Record Table names a recorder template with directions. Owner approved wrapping the panel's per-type branches once (`renderTypePanel`). Tests 175 / 3171, tsc 0. Planner verified the code 2026-10-13. Owner-checked 2026-10-13 with the 50D1A test template: Tension-only Force draft → 2 pages (FRONT; Tension table + End of Certificate) |
| 50D1A | Admin script `npm.cmd run create:test-pdf-template -- --recorder-template "<name>" [--apply]` (`scripts/createDirectionTestPdfTemplate.ts`): writes the 3-page test PDF template "TEST 50D1 - delete me" (report-only by default; refuses 0/2+ recorder-template matches, wrong directions, or an existing test template). Read-back via `createTemplate` → `getTemplate` keeps every rule. Test in `src/services/__tests__/phase50d1aDirectionTestPdfTemplate.test.ts`. Tests 176 / 3192, tsc 0 |
| 50D2 (+corr.) | Report TEXT blocks are filled once per performed direction (once per record without directions), frozen at commit as `reportText` on each committed direction (or the record), shown in the DRAFT preview record. New, only inside `{…}` of a text block: `FIXED(x, n)` (Excel rounding, comma thousands), `NUMTEXT(x)` (as recorded, comma thousands), `DECIMALS(x)`, `DIR_NAME`, `DIR_UNIT`, `UUC_UNIT`; refused by Verify anywhere else. A placeholder that cannot be filled prints `[unresolved: …]` (bold red); commit and review go on, **Approve is refused** (service, inside the transaction, and the button greyed with the reason in red). Record page: "Certificate text" box per direction above the buttons. Test Data: "Show certificate text" button. A template with no text block gives the same result and commits a byte-identical document. First run stopped (planner's prompt broke the 49G guard); corrected so `texts` exists only with a text block. Tests 178 / 3266, tsc 0; no existing test edited (planner checked sizes/dates of `src/services/__tests__`). Owner-checked 2026-10-14 (Test Data: `Tension: 50 kN, r = 0.01 N`, then the red marker). |
| 50D2B | Text element can print a frozen sentence: `TextElement.certificateText { blockId, directionId? }`; one helper `pdf-renderers/certificateTextSource.ts` (`certificateTextFor`) used by the renderer (`resolveTextElementContent`, new first branch) and `validateTemplate`. One direction = its sentence; no direction chosen = every performed direction in template order joined with "; "; not performed = nothing, not missing; performed without the sentence = listed as missing ("certificateText.<id> (<dir>)", section "record"). Marker prints as typed. Builder: Add → Calibration Record → "Certificate Text"; Properties "Certificate sentence" (Sentence list of text blocks, Direction list, amber note when none) replaces "Content". ADR-017 D9 amended. Tests 181 / 3302 (+36), tsc 0; no existing test edited (planner checked file dates). Owner-checked 2026-10-15 (builder). Its files move to docs/completed/ in 50D3 Task 5. |
| 50D3 | Free Remark per direction: `REMARK` in report text (template with directions only; blank = "", never a marker); box "Remark (prints on the certificate)" in each direction panel, only when a text block uses REMARK; editable only while Draft; frozen at commit normalised (line breaks → spaces, trimmed); copied to a revision. Tests 183 / 3343 (+41), tsc 0. Planner-verified and owner-checked 2026-10-16 (Test Data) |
| 50D3B | Report-text-only `POINTS_WHERE(PT, FLAG)` and `CROSSOVER_POINT(PT, STD)` (bare column names; text, "" when none; crossover = equal neighbouring points, different equipment, first only). With helper columns `B20`/`NA` and `col_sum`, one REM text block reproduces the Excel's W147/A158: 12 cases exact, and the Force golden data gives exactly A158/A247. The REM text to paste is in `PHASE_50D3B_RESULT.md` §4. Tests 184 / 3387 (+44), tsc 0; no existing test edited (planner checked file dates). Planner-verified 2026-10-16; no owner screen check (agreed) |
| 50E | Reference Standards table + the two signature blocks. New `'standards-table'` element (fixed header + 6 lines filling its height, columns 28/20/18/16/18 % with the Excel A65 headers, due date DD/MM/YYYY, "-" for blanks, one line per cell shrunk to a 6 pt floor then clipped, Thai → Sarabun), renderer `pdf-renderers/renderStandardsTable.ts` reading `certificateStandardsList`; a 7th standard refuses the whole render ("This record lists 7 reference standards; the certificate has room for 6."), a Job PDF draws nothing. `DigitalSignature.signerPosition` frozen at signing from the user's Position; a blank Position disables Review and Approve with the reason (screen only — the service guard would fail 4 existing test files, see RESULT §2c). Add panel → Calibration Record gained 9 items (Reference Standards + 4 each for Reviewer/Approver); an unsigned signature prints NOTHING (never "-", even with Continue) and is never reported missing, through one helper `isRecordSignatureKey`. Tests 192 / 3437 (+50), tsc 0. Two existing test lines changed under owner rulings R1/R2 (below). **Owner-checked 2026-10-16**: standards table (thermometer first, 2 lines + 4 empty, DD/MM/YYYY) and both signature blocks (image + name + position + date) printed on a real certificate. Planner-verified 2026-10-16 (scope: exactly the files listed in the RESULT; the two test-line edits checked). Files in docs/completed/ |
| 50F | A voided record never prints or previews: `assertPrintable` (`recordTemplatePrintService.ts`) throws `RecordNotPrintableError` "This record is voided. A voided record cannot be printed." before anything is read (validate and generate); the record page shows the grey line "A voided record cannot be printed." instead of the Print/Preview button. DRAFT / SUPERSEDED stamps and the missing-data "Continue → '-'" unchanged (owner decisions below). Tests 194 / 3452 (+15), tsc 0; no existing test edited (planner checked file dates: only the 4 named src files changed). Planner-verified 2026-10-16. Files in docs/completed/ |
| 50G1 | PDF template versions + archive, ALL templates. Every `updateTemplate` (builder Save, Recorder Rename ID) is one transaction writing an immutable `pdfTemplateVersions/<id>_v<n>` (content, who, when) and `currentVersion` on the template; a template saved before 50G gets its stored content as `_v1` (recordedLater) at its first save. `createTemplate` unchanged (no version doc; loads as version 1). Delete → archive in `pdfTemplateArchive/<id>` (who/when), template and versions untouched; "Show archived templates" + Restore (Delete permission); History link on every card ("Version n · name · DD/MM/YYYY HH:mm"). Print pickers and the Staff list hide archived; a Job linked to an archived template still prints (`getTemplate`). Rules: two new top-level blocks (versions: create needs pdfTemplates.edit, never update/delete; archive: create/update need pdfTemplates.delete, never delete); `pdf_templates` block untouched. First run stopped at its gate (planner's "third argument is safe" was wrong); owner ruling Option A: 4 builder test lines gained a third expected argument (`PdfTemplateBuilderModal.test.tsx:135,150`, `…phase48f.test.tsx:116,138`). Tests 197 / 3478 (+26), tsc 0. Planner-verified 2026-10-16 (changed files = exactly the RESULT list). **Owner: deploy rules FIRST, then the code** — otherwise every template list fails to load. **Owner-checked 2026-10-16** (TEST 50D1 template: History v1–v3, archive hides it from the Record picker, Restore brings it back; left archived). Files in docs/completed/ |
| 50G2 | A certificate remembers its layout. First generation on screen of an Approved/Superseded certificate locks the chosen PDF template + version BEFORE the preview may open (lock fails or someone else locked first → no preview, red text); Cancel on missing data = no lock. Later prints: no picker, the locked version's content (`pdfTemplateService.getTemplateAtVersion`: version doc, else live only if still that version), also when the template is archived. "Change Template" hidden for final records. Admin-only "Change layout" (picker → confirm → template at its CURRENT version; same template again = move to its current version). Lines under the button: "Certificate layout: <name> · Version n" + one history line per lock/change. Stored outside the record: `certificateLayouts/<recordId>` (create by anyone printing a final record, update Admin only, never delete) and immutable `certificateLayoutEvents` (each with templateId, for 50G3). New `certificateLayoutService.ts`. Draft/committed/reviewed unchanged. Tests 200 / 3519 (+41), tsc 0; no existing test edited (planner checked file dates; changed files = exactly the allowed list). Planner's owner-check version numbers were 1 too low (rename after Duplicate is a Save); RESULT §7 corrected them. **Owner: deploy rules FIRST.** Planner-verified and owner-checked 2026-10-17. Files in docs/completed/ |
| 50G3 | Admin "Reset versions" in a PDF template's History (shown to Admin only, above Version 1, confirm box). Current content becomes Version 1 (`reset: true`, by the Admin; History line "Version 1 · Reset by … · DD/MM/YYYY HH:mm"), every other version deleted, template `currentVersion` 1 only. Refused, nothing written, when any `certificateLayoutEvents` names the template (templateId or fromTemplateId). Rules: versions block only — Admin may delete versions and rewrite `_v1` at reset; owner-approved edit of exactly two lines in the 50G1 rules test (:54-55). Tests 202 / 3538 (+19), tsc 0. Open: test title :50 still says "never update or delete"; screen lower-cases role, rules compare exact 'admin' (as 50G2); lock-vs-reset same-second race accepted. Planner-verified and owner-checked 2026-10-18. Files in docs/completed/ |
| 50H1 (+corr.) | New recorder template **"Force ISO 7500-1 Rev.2"** = the 49I Force template + helper columns B20, NA, PTNZ (end of section M) + 13 report text blocks MODE, RANGE, ENV, RES, LLV, FN, RESID, F0, REV, WORST, F0CLS, OVERALL, REM. File `src/services/__tests__/fixtures/forceIso7500CertificateTemplate.ts` (`FORCE_CERT_TEMPLATE`), imported with the existing `import:template`; old 49I file untouched. Test `phase50h1ForceCertificateText.test.ts` (17): golden data both directions = Excel Report text character for character except the deliberate differences (G19/G27 per direction; A76 "0.01 N"; A77 "0.001 kN"; A103 second sentence removed; A152 "(mean of machine readings) = 0.02333 kN"), plus 3′ not done, one direction, f₀ N/A, UUC unit kN (= Excel "0.01 kN" / "1 kN" / "0.02 kN"). Correction: planner's residual rule used r's decimals in N on a kN value; now decimals of r converted to the reporting unit (owner 2026-10-19). Tests 203 / 3555, no existing test edited. Owner imported Rev.2, archived the old "Force ISO 7500-1", published Rev.2 (2026-10-19). Corrected RESID line pasted into Rev.2 and published; **owner-checked 2026-10-19** (Test Data certificate text, no error). Planner-verified 2026-10-19. Files in docs/completed/ |
| 50H2A | Record Table printed header + Sarabun on request. · `RecordTableElement.headerRows?: { cells: { text, colSpan?, rowSpan? }[] }[]`. The planner's `Cell[][]` was a nested array, which Firestore cannot store. The first run stopped at the gate, and the owner ruled Option A. · Laid out like an HTML table over the printed columns. A header that does not fit throws "The printed header of this Record Table does not fit its <n> columns." and the print stops. · `{DIR_UNIT}` = the direction's reportUnit (else the record's). "\n" is a line break. Text is centred and never truncated. · One shared `placeRecordTableHeaderGrid` + `layoutRecordTableHeader` is used by both measure and draw. Without headerRows, the draw calls are identical to before. · Builder: one grey line "Printed header: set by script (n rows)". · Font: `font: 'Sarabun'` (any case) on text elements, record-table `headerStyle`/`cellStyle`/`sectionHeaderStyle.font`, and the new `StandardsTableElement.font` → Sarabun. If Sarabun is not loaded → "The certificate font (Sarabun) could not be loaded…". · `normalizePdfText` maps ₙ→n and ᵢ→i. · Tests 205 / 3577 (+22), tsc 0. Changed files = exactly the allowed six plus the two new tests; no existing test edited (planner checked file dates). Planner-verified 2026-10-19; no screen check (nothing visible until 50H2). Files in docs/completed/ |
| 50H3 | Received Date = the Job's Start Date (owner: Start Date is always the day the item was received / the team arrived on site). No new field; key stays `startDate`. Snapshot `job.receivedDate` = `startDate || receivedDate || ''` (draft and revision); re-read from the Job at commit and in Draft preview (like 50C); blank at commit → refused "Received Date on the Job is blank. Enter it on the Job, save, then commit again." (listed under "Not yet complete" in preview, preview still opens). Labels "Start Date" → "Received Date" (Job form + hint, builder lists, Add panel display name, CSV export); "Job Date (Received)" → "Job Date (not used)". Owner rulings in Claude Code: 12 test fixtures got `startDate: '2026-01-01'`; 3 commit SHA-256 constants re-recorded (proven: only receivedDate differs). Tests 208 / 3626 (+17), tsc 0. Not changed: Excel copy-text row "Received" (`JobModal.tsx:861`) still reads old `receivedDate` before `startDate`. Planner-verified + owner screen check 2026-10-19. Files in docs/completed/ |

## Current
Nothing in flight. **50H3 closed 2026-10-19**: planner-verified (tests 208 / 3626, tsc 0) and owner screen check passed. Received Date now prints from the Job's Start Date (shown as "Received Date"). Files in docs/completed/.
- 50H2 closed 2026-10-19 (planner-verified + owner check). Owner ruling A: Received Date bound to `job.receivedDate` (now filled by 50H3), Issued Date to `record.approvedAt`.
- Possible follow-up (not asked for): the Excel copy-text row "Received" reads an old `receivedDate` before `startDate`, so it can differ from the certificate for a Job holding an old value.
- Layout note: table column widths are set by the renderer from content (Run 1–3 narrow, k/U wide); numbers right-aligned.
50H2A closed 2026-10-19 (planner-verified).
Was next: **50H2**. It is the script that creates the Force certificate PDF template (6 pages as the Excel Report) plus a test comparing the printed text with the Excel. Then the owner's screen check.

For the 50H2 script:
- use `headerRows` (the two Excel headers are in `completed/PHASE_50H2A_PROMPT_…` and its tests);
- set `font: 'Sarabun'` on every text element, every record-table style and the standards table;
- do NOT use checkbox elements, charts or TREB tables, which still print in Helvetica whatever the template says (50H2A RESULT "Not covered").

**Owner action before the 50H2 check.** In Recorder Templates → "Force ISO 7500-1 Rev.2" → section M, set the Number format to Fixed for:
- F1, F2, F3, F3R → 2 decimals;
- QM, B, V → 3 decimals;
- A → 4 decimals;
- K, REPU → 2 decimals.

## Owner decisions for 50H2 (2026-10-19)
- Header logo, address, phone and website come from Company settings (live), not typed into the template; footer text and form number typed fixed.
- "Received Date:" spelled correctly (Excel says "Recieved").
- Owner confirmed the company logo prints on today's Job PDFs (so `company.logo` = stored `logoBase64` works; Company settings saves only `logoUrl`, so check it is the current logo).

## Owner decisions for 50H2A (2026-10-19)
- The 50H2A split comes before the script. The results and classification tables print the Excel's header: 3 rows, with cells that span columns or rows, and a unit row (kN/N per direction).
- Decimals are set by the owner in the builder (list above), not by a Rev.3 import.
- No thousands comma in table numbers for now ("5000.00").
- The Calibration Method paragraph on page 2 is static text with "SCS-CP-01". Force always uses SCS-CP-01.
- The whole certificate prints in Sarabun. Reason: Helvetica cannot draw ′ → ₀ q̄; Sarabun has them.
- Sarabun has no ₙ/ᵢ, so they print as plain "n"/"i" ("Fn", "Fi"), at PDF time only.
- 2026-10-19: header stored as rows of `{ cells }` (owner ruling Option A, nested arrays not storable).
- No header editor in the builder. The 50H2 script writes the header, and the builder shows one read-only line.
- Planner note: the Excel prints the calibration point column with "#,##0" (0.5 → "1"). The app prints the point as recorded. This is a deliberate difference, the same rule as the Calibration Range sentence.

## Owner decisions for 50H (2026-10-18/19)
- Split: 50H1 = sentences in a NEW recorder template "Force ISO 7500-1 Rev.2" (done); 50H2 = a script that creates only the new
  certificate PDF template following the Excel (the test PDF templates were deleted by the owner).
- Header/footer exactly as the Excel: logo + company address + "Page x of y"; Request No. and Certificate No. top right on every page;
  footer reproduction text + form number `LAB-FM-CP-01-002 Rev.02 Eff. 10-03-2026` typed fixed in the template.
- Front page Mode of Calibration with both directions: "Tension and Compression" (block MODE).
- **Run 3′ (Decreasing) column IS printed** in the results table (changes O6); when 3′ not performed every cell shows "-" (as Excel).
  Mean column still not printed; % of Fₙ column not printed.
- A103: only "Fₙ = maximum force of the calibrated range = <Fₙ> <unit>." (block FN); A104 kept exactly as the Excel (static).
- Residual force: reporting unit, decimals of r converted to the reporting unit (0.01 N, kN → 5 decimals).
- Planner calls (not objected): dates DD/MM/YYYY; signature labels "Reviewed by:" / "Approved by:"; Condition of Machine static "Normal";
  Mode of Calibration on each direction page static ("Tension"/"Compression"); Calibration Curve not printed.
- Heads-up for real jobs: the Excel sample machine reads 2.00/25.01 kN, so its r is likely 0.01 kN, but the job item says N. Type the
  Job item Unit as the machine display shows it; then RES/LLV/RESID equal the Excel.

## Owner decisions for 50G3 (2026-10-16)
- Reset (Admin only): the template's current content becomes version 1, earlier versions are removed; History keeps
  one line "Reset by … on …".
- **Refused when any certificate has EVER been locked to that template**, even if an Admin later changed it to
  another layout ("use Duplicate instead") — so the layout of every issued copy stays provable. Check against
  `certificateLayoutEvents` (every lock and change carries its templateId).
- Needs a rules change: `pdfTemplateVersions` is `delete: if false` today (50G1).
- 2026-10-17: owner approved changing exactly two lines of `firestoreRulesPdfTemplateVersions.phase50g1.test.ts`
  (:54, :55) to the new allow lines; a second reset keeps only the latest "Reset by" line. Planner chose: Reset
  button in the History dialog, Admin only, only above Version 1, confirm box; DRAFT previews never block a reset.

## Open items found by 50G2
- Screen `isAdmin` lower-cases the role; the rules compare `callerRole() == 'admin'` exactly (same as Void). A user
  stored as "Admin" would see Change layout and get a permission error. Pre-existing pattern.
- Event ids are `<recordId>_<ms>_<action>`: two events of the same kind on one record in the same millisecond fail
  loudly (rules refuse the second write); nothing is overwritten.
- The record used for the 50G2 owner check carries permanent layout history lines (locked to "TEST 50G2 - delete me").

## Open items found by 50G1
- A template created in the builder and saved again in the same session shows Version 1 as "saved before version
  history" (createTemplate writes no version doc, kept so because of the 50D1A key-for-key test). Wording only.
- Server still allows a hard delete of a `pdf_templates` document to holders of Delete (48G rules test locks that
  text); the app never calls it. Owner decided (2026-10-16): leave it — the server need not refuse.
- `PdfTemplateBuilderModal.test.tsx` and `PdfTemplateBuilderModal.phase48f.test.tsx` are untracked in git, so the
  Option-A edits cannot be shown by `git diff`; the RESULT's own before/after copies are the evidence.

## Owner decisions for 50G (2026-10-16)
- Split approved: **50G1** = versions + history + archive/restore for ALL PDF templates; **50G2** = a certificate
  remembers its template version, admin may change it, admin version reset.
- Every Save makes a new version (who, when); a version never changes. History is view only (no revert).
- Delete → archive (hidden from every print picker); Restore button; both use the Delete permission.
- Existing templates = version 1; Duplicate starts at version 1; Rename ID in Recorder Templates makes a new
  version; a Job already linked to an archived template still prints with it.
- 50G2: the layout is locked at the first FINAL print (Approved/Superseded; DRAFT preview never locks);
  reprints use the same template + version automatically; an admin may choose another layout (who/when kept).
  Records approved before 50G lock at their next final print.
- 50G2 reset (admin only): current content becomes version 1 and earlier versions are removed; **refused when
  any certificate has locked a version of that template** ("use Duplicate instead"); History keeps one line
  "Reset by … on …".
- 50G2 answers (2026-10-16): lock when the final certificate is first shown on screen (not on Print/Download, since
  the browser's PDF toolbar can print without our buttons); a revision locks at its own first final print; Admin =
  the Admin role; Admin may pick any non-archived certificate template at its current version, no old versions, no
  reason box; split approved: 50G2 = lock + reprint + change, 50G3 = reset.
- Not in 50G: company name/address/logo are still read live at print time (mentioned to the owner, not decided).
- Server note: the `pdf_templates` rules still allow a hard delete to holders of Delete (the 48G rules test locks
  that text); the app no longer calls it, and versions live in their own collection that nobody can delete.

## Owner decisions for 50F (2026-10-16, answers Q10/Q11)
- Voided record: no print and no preview at all; the data stays viewable on screen.
- Superseded record: prints, with the "SUPERSEDED — SEE REVISION" stamp (unchanged).
- Blank field on an Approved certificate: warning, then "Continue" prints "-" (unchanged).
- Not in 50F: ISO 17025 7.8.8.3 wording on a revised certificate ("replaces certificate …") — mentioned
  to the owner, not decided.

## Owner decisions for 50E (2026-10-16)
- The two signature blocks are the **reviewer** and the **approver**: signature image, name, position,
  signing date DD/MM/YYYY (Q3; decision O3 — not the Excel's technician "Calibrated by" block).
- Position = the signer's `Position` in User Management, **frozen at the moment of signing** (Q4: a title
  prints under each name, "ควรมี"; it was not stored anywhere before this phase).
- No Mr./Ms. prefix — the name as stored.
- Position blank → that person cannot Review/Approve; the button explains why.
- Reference Standards: at most 6 lines (as the Excel A66:A71). More than 6 → refuse to print, with the reason.
- Columns and headers as Excel A65:Q65: "Standard Name", "Calibrated Range", "Serial Number", "Due Date",
  "Traceability". Due date DD/MM/YYYY. Unused lines stay empty.
- Agreed defaults: in a preview, a signer who has not signed yet prints blank and is NOT reported as missing
  data; records signed before this phase print the position blank.
- Mid-build rulings (2026-10-16, both because an existing test blocked a decision above):
  **R1** `phase50d2CertificateTextScreens.test.tsx`'s mocked user gets `position: 'Metrologist'` (one fixture
  line, no assertion changed) so the position gate can exist; **R2**
  `phase50d2bCertificateTextControls.test.tsx:97` now asserts only the first two Add-panel items of
  "Calibration Record" (its own test name), so items could be added to that category.

## Carried to 50H from 50E
- **A reference standard whose ConversionEquation has no range prints "-" for Calibrated Range** (seen on
  the owner's 2026-10-16 certificate: "Standard Load Cell · - · 66841 · 16/12/2026 · NIMT"). The value is
  frozen at commit from the equation, so the range must be filled in Equipment Control BEFORE a record is
  committed — an already-committed record keeps the "-". Data, not code.
- The record page stays admin-only (`App.tsx:105`, `JobModal.tsx:2886`, owner decision 2026-10-08), so any
  real two-person review needs two admin accounts until that is revisited.

## Carried to 50H from 50D3B
- Paste the REM block from `PHASE_50D3B_RESULT.md` §4 unchanged, and add helper columns `B20` and `NA` at the END
  of section M (§4 table). Any change to the text → rerun `phase50d3bAutomaticRemark.test.ts` on the new text.
- A direction with no reporting unit prints `[unresolved: …]` in the crossover / non-accredited sentence (blocks
  Approve); the Excel would drop the unit. Kept as the safer behaviour.
- The helper columns B20 / NA will show in the technician's grid; Record Table prints only chosen columns.

## Owner decisions for 50D3 (2026-10-15)
- Split approved: 50D3 = free Remark typed by the technician; 50D3B = template capability for the Excel's three
  automatic Remark rules (`Report!W147` → `A158`), checked against the Excel wording character by character.
- One free Remark **per direction**, printed in that direction's "Remark:" sentence after the automatic ones.
- Only the technician edits it, **only while Draft**; frozen at commit; a later change needs a revision.
- Agreed defaults: the box shows only when the template prints REMARK; at commit line breaks become spaces and
  the ends are trimmed; Thai allowed; a revision copies the remark; a long remark may be clipped (box height in 50H).
- Templates without directions get no REMARK (not needed now).

## Owner decisions for 50D3B (2026-10-16)
- 20 % rule as the Excel: the sentence prints when 1–4 points (zero excluded) are below 20 % of F_N; 5 or more → none.
- Crossover as the Excel: the same point in two consecutive rows measured with different load cells (different
  equipment); same equipment with another equation does not count; only the first crossover is named.
- Non-accredited = every non-zero point whose CMC column shows "-" (below 1 N or above 247,000 N, compared in
  newtons — not the Excel's kN-vs-N mismatch in W144–W146).
- Agreed defaults: numbers print as recorded with a thousands comma (Excel "#,##0.###" differs only past 3
  decimals); the free Remark follows the automatic sentences; no owner screen check in 50D3B — the real Force
  template gets the sentences and the helper columns B20 / NA in 50H.
- Design: two new report-text-only functions `POINTS_WHERE(PT, FLAG)` and `CROSSOVER_POINT(PT, STD)`; rule 1
  uses a helper column and `col_sum`. The full REM block text is in the 50D3B prompt and will be in its RESULT.

## Open items found by 50D3 (wording only)
- `docs/FORMULA_REFERENCE.md` "Report text only" still says "These six…" / "ทั้งหกชื่อนี้" (now seven, REMARK added).
- `TestDataRecordPreview.tsx` comment :362-365 lists only DIR_NAME, DIR_UNIT, UUC_UNIT.
- `reportBlockText.ts:149` (`effectiveBlockText`, Phase 26) still describes a per-record override of template text.
- "Uses REMARK" is a word match inside a placeholder, so `{"REMARK"}` also shows the box. Harmless.

## Owner decisions for 50D2B (2026-10-14)
- Front page, two directions: ONE line, parts joined with "; " (e.g. "Tension: 2-50 kN; Compression: 500-5,000 N").
- The direction name always prints, also when only one direction was performed ("Tension: 2-50 kN").
- In the DRAFT PDF an `[unresolved: …]` marker prints as plain text in the sentence's own style (not red).

## Owner decisions for 50D2 (2026-10-13)
- Print all three: the residual-force line, the reversibility statement and the automatic Remark.
- Residual force = mean of all three residual-zero readings Z1–Z3 of that direction (not the Excel's first two).
- "Machine Resolution, r:" prints the value and unit as recorded for that direction (e.g. "0.01 N"), not converted.
- Front page, two directions: Calibration Range and Environmental Condition each print one part per direction
  (e.g. "Tension: 2-50 kN; Compression: 500-5,000 N").
- Remark = the Excel's three automatic rules (below 20 % of F_N, crossover point, below the accredited minimum),
  stored as editable conditions and wording in the template, PLUS a free remark the technician may type per record.
- A sentence that cannot be filled prints a loud [unresolved: …] marker; it does not block commit or review but
  **blocks Approve** (ADR-017 D7 safeguard accepted).
- Lower limit (already decided, 2026-10-11): r converted to the reporting unit × 400/200/100/67 for class 0.5/1/2/3.
- Split approved (2026-10-13, 2nd round): 50D2 = sentences filled per direction, frozen at commit, marker blocks
  Approve; 50D2B = PDF element printing one direction or all performed directions joined; 50D3 = Remark;
  putting the real sentences into the Force template and checking them against the Excel = 50H.
- On a record the technician may edit only the free Remark; every other sentence comes from the template.
- Residual force line: "(mean of machine readings)" (Z1–Z3 are the UUC's own readings, not the reference's),
  unit as recorded, same number of decimals as r.
- Calibration Range prints the points as recorded (0.5-5 kN), with a thousands comma (500-5,000 N); not Excel's
  whole-number rounding.
- For 50H (not yet asked): Excel A103 ends "Nominal force is expressed as a percentage of Fₙ." and A104 mentions
  Run 3′, though % of F_N and F′ are not printed (O6). Ask the owner before building the template.

## Next (proposed by 50A, not yet approved)
| Phase | Scope |
|---|---|
| 50D2 | Composed and conditional text per the decisions above (may split: Remark as 50D3) |
| 50E | Standards table (`certificateStandardsList`) and signature block |
| 50F | Print gate by status (incl. voided and superseded) and the missing-data rule |
| 50G | PDF template versions, archive instead of delete, record remembers the version printed (independent) |
| 50H | Build the Force certificate template and check every printed string against the Excel |

## Open questions from 50A (for the owner, see `PHASE_50A_RESULT.md` §7)
Q1 answered: every status before Approved, Draft included · Q2 answered: the Job item's number · Q3 answered: reviewer + approver ·
Q4 answered: a title under each name · Q5 answered: calibration date = Job item, issued date = approval date; blank number or date blocks commit · Q6 answered 2026-10-13 (all three printed, see 50D2 decisions) · Q7 answered 2026-10-13 (as recorded, not converted) · Q8 DD/MM/YYYY everywhere · Q9 answered: no page for the other direction · Q10 blank field on an Approved certificate · Q11 voided / superseded printing ·
Q12 answered: at most 20 points per direction (thousands separator still open) · Q13 automatic layout choice · Q14 when a layout
version is made.

## Open items found by 50F
- **The Voided Records (recycle bin) link never opens the voided record.** It points at the item
  (`VoidedRecordsPage.tsx:211`); the record page loads the item's LIVE record, and if none is left it
  **creates a new Draft at once** (`RecordEntryPage.tsx:258-266`, `resolveRecordForItem`). A voided record is
  seen on screen only right after pressing Void Record on its own page. Not decided.
- The flaky timeout `pdfTemplateRenderer.test.ts` "treb-table uses Thai-safe font pipeline…" repeated in 50F
  (run 1 failed at 5025 ms, run 2 green). Now seen in 50C and 50F.

## Open items found by 50A / 50B / 50C / 50C2 / 50D1 / 50D2
- **Wording out of date (50D2):** `ReportBlock.text` doc comment (`types/index.ts` ~:1015) and ADR-017 D5 still say a technician may override text per record; owner decision 2026-10-13: only the free Remark (50D3) is editable. Fix in 50D3.
- **Certificate Text element is 300 × 20 pt by default and clips to its height** (existing text behaviour): a long sentence (reversibility, Remark) needs a taller box — set it in 50H.
- In the builder the button is "+ Add text block"; a new block starts with an empty ID. Test Data forgets its inputs when you leave the tab.
- The Force template in Firestore has no text block yet; the real sentences go in at 50H.
- **Flaky test:** `PdfTemplateBuilderModal.phase48e.test.tsx` "Ctrl+G with 3 selected → grouped as \"Group 1\"…" failed once in a full run (50D1A), passed alone 3/3 and in the next full run. Cause unknown. If it repeats, note it.
- **`scripts/__tests__/` is never run** by `npm test` (`vite.config.ts:17` includes only `src/**`), so `adminScriptImports.test.ts` is dead. `tsc` also skips `scripts/` and all tests. Script tests belong in `src/services/__tests__/`.
- **"Page Number Pattern" in Page Settings does nothing**: the renderer never reads `template.pagePattern` (50D1). Page numbers print only through a text element bound to `page.counter` ("Page x of y"), `page.current` or `page.total`. Use that in 50H.
- A page or element with a direction rule is also skipped by the missing-data check on a Job PDF (no record = not performed). Harmless: the rule can only be set on templates with a direction record table.
- **The Force ISO 7500-1 recorder template is now PUBLISHED (active) on Universal Testing Machine** (owner, 2026-10-12, to test 50C2). Do NOT archive it: an archived template cannot be published again from the app (Publish hidden for archived, `RecorderTemplateBuilderPage.tsx:1250`; no restore). A Void-ed test draft may remain on the test Job.
- The "test" recorder template on Compression Testing Machine is **archived** (seen 2026-10-12); that equipment type has no active template.
- Record Table prints the **raw standard key** (e.g. "CAL-FRC-002::dRY…") in the Standard column, and a wide Force table runs off the page with odd header wrapping. Template/layout work for 50H.
- On a failed draft creation the record page retried `createDraftRecord` 8 times (console, 2026-10-12). On success only one draft was made (owner-checked). If two drafts ever appear for one item, look at `RecordEntryPage.tsx` `loadRecord` (~:207).
- **Real Jobs must have the certificate number and calibration date filled on the Job item before a record can commit** (50C). Expected, but tell technicians before Record opens to them.
- **Flaky timeout:** `pdfTemplateRenderer.test.ts` "treb-table uses Thai-safe font pipeline…" timed out once (5000 ms) under full-suite load in 50C; passed alone and in later full runs. If it repeats, note it.
- The "item is no longer on job … so its resolution and unit cannot be read" commit error (`calibrationRecordService.ts:~1116`) no longer names everything read at commit. Wording only.
- A draft shows the Job values untrimmed; commit trims them (50C). Cosmetic.
- `phase49fNoDirectionsGate.test.ts:5` header says "left unedited afterwards", but 50C edited it under owner-approved F2. Comment only.
- **50B seen on a real PDF for Tension only** (50C2 owner check, 2026-10-12). Compression in a second table not yet seen.
- **Thai in a record table now throws if the Sarabun font cannot load** (same rule as text elements), instead of drawing garbage.
- Record-table header units still come from `record.columnUnits`, not the direction's reporting unit; decimals unchanged (later phase).
- **A voided record prints with no watermark**, as if approved (`recordTemplatePrintService.ts:35-46`,
  `RecordEntryPage.tsx:1560`).
- **`public/fonts/` (Sarabun) is untracked in git.** Commit it, or a fresh checkout prints Thai only if
  GitHub is reachable.
- **"Continue" on missing data prints "-"**, not "N/A"; nothing stops this on an Approved record.
- `toFixed` rounding differs from Excel on binary halves (e.g. 2.675 → 2.67); 0 hits on the golden set.

## Done — Phase 49 (Recorder Stage 2, Force / ISO 7500-1; files in docs/completed/)
| Phase | What it delivered |
|---|---|
| 49A | Fit audit of the recorder vs the Force Excel (C1–C20, gaps 1–12) |
| 49B | LOG10/INT, duplicate standard column rejected, UUC_RES / UUC_TO_N from the Job item |
| 49C | Record button in Jobs (admin only while in development) |
| 49D | Record inputs: checkboxes and text, REC_<ID>, inspection must be ticked to commit (Abnormal blocks) |
| 49E | Temperature rounds: no RH, round labels, rounds skipped by an unticked box; ENV_RH_ retired |
| 49F | Directions engine: per-direction rows, unit, resolution/unit override, summaries; DIR_IS_<ID>; commit only ticked directions |
| 49F2 | Directions screens: builder Directions card, Test Data "Preview as direction", one panel per ticked direction; F5 "no calibration point entered" |
| 49G | Column formulas may read a summary field built only from typed columns (e.g. `FN = col_max(M_PT)` → `M_PT / SUMMARY_FN * 100`); such fields are computed first over rows that hold data. Column names need the section prefix. Owner-checked 2026-10-10 |
| 49G2 | Residual zero per direction: template "Direction inputs" (e.g. Z1–Z3) shown in each direction panel, read in formulas as `DIR_IN_<ID>` (not DIN_, to avoid clashing with a section DIN); blank is never 0; a blank or non-number box in a ticked direction blocks commit (owner G2-1); frozen at commit, copied on revision. Owner-checked 2026-10-10 |
| 49H | Standards list for the certificate: technician picks the temperature instrument (TMP only, one per record, required to commit); new Traceability field on equipment; frozen snapshot adds equipment name/traceability; `certificateStandardsList` (thermometer first with Capacity, one line per device, all equation ranges joined, "-" for blanks) ready for Stage 3. Owner-checked 2026-10-11 |
| 49I | Force ISO 7500-1 template as a tested file: all 540 values of both directions equal the fixed Excel (`FORCE_RECORD_FINAL.xlsm`, 4 fixes applied); lower limit = r (converted) × 400/200/100/67; Thai typing guide |
| 49I2 | `npm.cmd run import:template` creates a template from a file as a draft (report-only unless `--apply`; refuses a duplicate name). Force template imported 2026-10-11 as draft under Universal Testing Machine; Test Data 2 kN row and summary owner-checked 2026-10-11 |
| 49J | Test Data looks like the record page: Job item box, record inputs, named temperature rounds, one panel per ticked direction, grey variable names (Test Data only), live calculation, nothing saved |
| 49K | On screen, wholly blank rows are ignored by summaries (as commit does); a summary waiting on another shows grey, not red; the same in View calculation |
| 49K corr. | A summary over a formula column that is waiting is grey, and a genuine error stays red. Summaries now sit on their own "Summary" tab (TREB add_tab was off, so they had been written onto Sheet 1 on every screen). Owner-checked 2026-10-12 |
| 49L (+corr.) | A wholly blank row shows nothing in its formula cells. View calculation matches the grid's colour (waiting is grey, a genuine error is red) and names the root missing inputs ("Waiting for: …"). A stray scratch test was removed. Owner-checked 2026-10-12 |
| 49M | The section band over the grid no longer turns black to the right. TREB painted a merged band only into two tiles, so the band is now unmerged with every cell tinted. Owner-checked 2026-10-12 |

## Open items carried from Phase 49 (not decided or deferred)
- **Unit conversion** (kN/N/gf/kgf): e.g. a load cell outputting kN does not convert when N is
  chosen. Deferred by the owner until the Record structure is stable.
- **Revision does not copy `reportUnit` / column units** (found in 49D, pre-existing). Owner
  has not decided whether to make it a phase.
- **Restore backup on a template without directions** may leave the grid showing old values
  until reload (found in 49E/49F2, pre-existing). Not decided.
- **Test Data column order:** inputs are listed before formula columns regardless of the set
  order (pre-existing). Not decided.
- **Help text / variable list / autocomplete** do not describe REC_, UUC_, DIR_IS_, DIR_IN_ or SUMMARY_
  in column formulas (`FormulaHelpModal.tsx`, `formulaVariableList.ts`, `formulaSuggestions.ts`).
  Stale comments: `variableDocs.ts:56`, `evaluator.ts:50` (ENV_RH). Not scheduled.
- **Verify does not report a loop between summary fields** (A reads B, B reads A). Pre-existing,
  found in 49G.
- While testing, **never commit a record with complete data**: a successful commit takes a real
  certificate number.
- **Traceability is set only through Equipment → Edit** (49H). The registration wizard and the CSV export do not have it. Fill it for every real standard before certificates are printed.
- **A CAL-TMP device must exist in Equipment** for the temperature-instrument list to offer anything.
- **Excel Report A77/V77 (lower limit)** still prints "r × 100 = 1 kN" (unit not converted, class 3 uses 50). The app uses the owner's rule (converted r, 400/200/100/67). Fix the Excel to match.
- **Running admin scripts in PowerShell:** use `npm.cmd`, not `npm` (plain npm drops the `--` options). The service-account key lives outside the project folder.
- **One unidentified test failure** in one full run during 49I2 (next three runs green). If it reappears, note the `FAIL` line.
- **Report-block cell reading a failed summary** still shows red "'SUMMARY_X' is not a known summary field." (49K fixed summary fields only).
- **Test Data starts with one row** (49J). Since 49K, extra blank rows no longer hold the summary, so it could start like a record. Not decided.
- **MockupHarness** (old Test Data) is dead code in RecorderTemplateBuilderPage.tsx, kept for its tests. Removal needs the owner to see the diff.
- **Drafts saved before the 49K correction** of a template with summary fields may have summary label text in the first column and a cleared standard in rows 1–5 (summaries were written onto Sheet 1 and autosaved). Check any such draft (only admin test drafts are expected, since Record is admin-only).
- **The Summary tab shows column letters and row numbers** (Sheet 1 does not). Cosmetic.
