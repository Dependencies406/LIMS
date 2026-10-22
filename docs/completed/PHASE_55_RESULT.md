# Phase 55 — Item Search: result

Built 2026-10-22 from `docs/PHASE_55_PROMPT_ITEM_SEARCH.md`. Not committed, not deployed.

## 1. Pre-work (CLAUDE.md RULE 3/4/8)

| Check | Result |
|---|---|
| `git branch` | `* feature/trace-ui` (others: feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142) |
| `git worktree list` | one worktree only: `C:/Users/seela/Desktop/LIMS-New  1d40ce8 [feature/trace-ui]` |
| `git status` | clean except untracked `docs/PHASE_55_PROMPT_ITEM_SEARCH.md`, `docs/PHASE_55_STATUS.md` |
| node processes | 4, all the PDF viewer MCP server: `C:\Program Files\nodejs\node.exe ... npx-cli.js -y @modelcontextprotocol/server-pdf --stdio` (PIDs 14752, 22136) and `node C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\@modelcontextprotocol\server-pdf\dist\index.js --stdio` (PIDs 5256, 24068) |

No dev server was running. Nothing runs from `LIMS-New-Backup`. All work done in `C:\Users\seela\Desktop\LIMS-New`.

## 2. Baseline and final

| | Test files | Tests | `npx tsc --noEmit` |
|---|---|---|---|
| Baseline (before any edit) | 227 passed | 3919 passed | 0 errors |
| Final (`npm test`) | 229 passed | 3961 passed | 0 errors |

+2 files / +42 tests: `previousCertificates.test.ts` (19), `ItemSearchPopup.test.tsx` (23). No existing test was edited.

## 3. Context facts checked (lines actually found)

| Fact | Found | OK? |
|---|---|---|
| `Equipment` in `src/types/index.ts:103-133`, fields as listed (incl. `no?`) | 103-133 | yes |
| `Job` `:225-262` with customerCode, status, equipment, isDeleted?, createdAt | 225-262 (`JobInput` at 264) | yes |
| `jobService.getAllJobs(includeDeleted = false)` `:140-163`, non-deleted, createdAt a Date | 140-162; uses `firestoreToDate` | yes |
| `firestore.rules:754` `allow read: if request.auth != null;` inside `match /jobs/{jobId}` `:727` | 754 / 727 | yes |
| `customerEquipmentHistory.ts:70` `formatDateDMY` | 70 (also rejects non-calendar days like 2025-02-31) | yes |
| `customerEquipmentHistory.ts:150` skips isDeleted / Void / Superseded | 150 | yes |
| JobModal `:186` currentJob | 186 | yes |
| `:381` equipment state | 381 | yes |
| `:907-918` applyCustomerFromRecord | 907-918 | yes |
| `:944-959` handleCompanyNameChange | 944 is its doc comment; function 945-960 | yes (off by one) |
| `:1195-1206` handleEquipmentTypeNameChange via `getConfigByEquipmentName` | 1195-1206 | yes |
| `:1270-1300` duplicateEquipment | 1270-1300 | yes |
| `:1629` formDisabled | 1629 | yes |
| `:1694-1700` popup pattern | 1694-1700 | yes |
| Card `:2825` map, Duplicate `:2899-2910`, check `:2993` | 2825 / 2899-2910 / 2993 | yes |
| Table `:3357` map, "Dup" `:3460-3470` | 3357 / 3460-3471 | yes (off by one) |
| JobModal test files mock jobService without getAllJobs; fixtures have `customerCode: 'C1'` | all five confirmed (phase48c :81-82, phase49c :80-81, phase50h3 :76-77, CertificateNumberGenerateControl :98-99, JobAssignmentModal :47-52) | yes |

**Error found in the prompt (outside the Context list):** the "Model and effort" header says JobModal is rendered by
*six* test files. It is **five** — the five listed in Context. `JobsPage` and `JobDetailPage` (the only other importers of
`JobModal`) have no tests. Task 1.3 and the Context list already say five, so this changed nothing; I did not stop for it.

## 4. Files

Created:
- `src/utils/previousCertificates.ts` (1-132) — `PreviousCertificate`, `listPreviousCertificates`,
  `filterPreviousCertificates`, `itemHasDetails`, `fillItemFromCertificate`. Pure (imports only types and `dateUtils`).
- `src/utils/__tests__/previousCertificates.test.ts` (1-336) — 19 tests.
- `src/components/ItemSearchPopup.tsx` (1-98) — the popup; imports `formatDateDMY` (not copied).
- `src/components/__tests__/ItemSearchPopup.test.tsx` (1-514) — 13 popup tests + 10 JobModal wiring tests.

Edited `src/components/JobModal.tsx` — additions only (114 lines added, 0 removed):
- 30-36: imports.
- 1309-1382: Item Search state, `loadPreviousJobs`, load effect, `previousCertificates` memo,
  `itemSearchBlockedReason`, `openItemSearch`, `applyPreviousCertificate`.
- 1773-1784: `<ItemSearchPopup>` rendered when `itemSearchRow !== null`.
- 2992-3003: card layout magnifier icon button, directly before Duplicate.
- 3565-3573: table layout "Find" button, directly before "Dup".

`duplicateEquipment`, saving, certificate-number generation and attachments were not touched.
`docs/PHASE_55_RESULT.md` is this file. **No other file was touched; no existing test was modified.**

## 5. How the five existing JobModal test files stay green

Their fixtures carry `customerCode: 'C1'`, so the load does run there. Their `jobService` mock has no `getAllJobs`, so
`jobService.getAllJobs()` throws a `TypeError` synchronously. That call sits inside `try/catch` in `loadPreviousJobs`;
the catch sets `previousJobsError` and clears the loading flag. The effect does not run the load again while an error is
set (a retry only happens when the popup is opened), so there is no loop and no unhandled rejection. The new buttons use
titles and the text "Find", none of which those tests query. Result: 37/37 tests in those five files pass, unchanged.
The wiring test "a service that throws synchronously…" reproduces this case on purpose.

## 6. Judgement calls — owner please check

1. **Wiring tests live in `ItemSearchPopup.test.tsx`.** The six-file limit has no JobModal test file, so the JobModal
   integration tests (with the JobModal mocks copied from `JobModal.phase50h3.test.tsx`, plus a controllable
   `getAllJobs` and `getConfigByEquipmentName`) are a second `describe` in that file.
2. **Retry timing.** If the background load failed, the *first* opening of the popup retries straight away (it shows
   "Loading…" then the list or the error). Each further opening after another failure retries again.
3. **Database reads.** As decided (decision 8), every Job form that has a customer code loads *all* jobs once —
   including when an existing job is just opened to look at it. With many jobs this is one full read of the `jobs`
   collection per form opened. Fine for now; if it gets slow or costly, it can wait until the button is pressed instead.
4. **Equipment type.** When the old item has an `equipmentTypeId` it is copied; when it has none, the row's type is set
   to '' and then looked up from the copied name, exactly as when a name is typed.
5. **Title when the form is read-only.** If the user cannot edit the job, the button is disabled but its tooltip still
   reads "Fill this item from a previous certificate" (the prompt gave no wording for that case).
6. **Same placeholder.** The popup's filter box and the card view's certificate-number box both say
   "Certificate number" (as the prompt asked), so in card view both are on screen while the popup is open. No existing
   test opens the popup, so they are unaffected; the popup box has autofocus, so typing goes to the filter.
7. A customer change (another customer picked, or the name edited so the code clears) only re-filters the loaded jobs;
   with the code cleared the buttons go disabled with "Pick the customer from the customer list first".

## 7. Owner screen check (ภาษาไทย)

1. เปิด Job ใหม่ ยังไม่เลือกลูกค้า → ที่แท็บ Items ปุ่มแว่นขยาย (มุมมองการ์ด) และปุ่ม "Find" (มุมมองตาราง) กดไม่ได้
   เอาเมาส์ชี้แล้วขึ้นว่า "Pick the customer from the customer list first"
2. ไปแท็บ Customer เลือกลูกค้าที่เคยมีใบรับรองจากรายการ → กลับมาแท็บ Items กดปุ่มค้นหา → pop-up เล็ก
   หัวข้อ "Find previous certificate — Item n" แสดงใบรับรองทุกใบของลูกค้ารายนี้ ใหม่→เก่า
   (แต่ละแถว: เลขที่ใบรับรองตัวหนา, ชื่อเครื่อง, S/N, วันที่สอบเทียบ วว/ดด/ปปปป, เลข Job) ถ้ายาวจะ scroll ในกรอบ
3. พิมพ์เลขบางส่วนในช่องค้นหา → รายการกรองทันที (ตัวพิมพ์เล็ก/ใหญ่ไม่มีผล); พิมพ์เลขที่ไม่มี → ขึ้น "No certificate matches …"
4. เลือกใบหนึ่ง → แถวนั้นได้ชื่อเครื่อง/Manufacturer/Model/S/N/Asset Tag/Calibration Point/Unit/Resolution/
   Calibration Methods/Accessories/Location/Remark ครบ ส่วนเลขที่ใบรับรอง, Calibration Date และไฟล์แนบยังเป็นของแถวเดิม
5. แถวที่มีข้อมูลอยู่แล้ว → ถามยืนยัน "Replace the details in Item n with certificate …?" ก่อนทับ (กด Cancel แล้วแถวไม่เปลี่ยน);
   แถวที่มีเลขใบรับรองแล้ว → ปุ่มกดไม่ได้ ชี้แล้วขึ้น "This item already has a certificate number"
6. ใช้ได้ทั้งมุมมองการ์ดและมุมมองตาราง
7. เปิด Job เดิมที่มีใบรับรองแล้ว → ใบรับรองของ Job ที่เปิดอยู่เองไม่อยู่ในรายการ; Job ที่ Void/Superseded/ถูกลบ ก็ไม่อยู่
8. คลิกพื้นที่มืดรอบ pop-up หรือกด Cancel → pop-up ปิด ฟอร์ม Job ไม่ปิดตาม
