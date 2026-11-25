# Phase 73B — RESULT: 48 Express-imported customers permanently deleted (production write)

Date: 2026-11-10. Firestore project `scs-lims`. Nothing was committed, pushed or deployed. No file under src/,
functions/, scripts/, firestore.rules, package.json or any test was touched; no dependency was added. The only new
repo files are this report and `docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json`. Scripts and logs are in the
session scratchpad `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\a1ab2e50-2f87-402f-998c-d95906f86530\scratchpad\`.

**Outcome:** 48 deleted, 0 skipped, 0 failed. Task 4 checks a–d all PASS. `customers` 317 → 269.

## Pre-work
- `git branch`: `* feature/trace-ui` (expected). Other local branches: claude/phase-75-email-code-login-5aad3b
  (checked out in a worktree), feature/analysis-module, feature/calculation-trace, feature/ci-test-gate,
  feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142.
- `git worktree list`:
  - `C:/Users/seela/Desktop/LIMS-New` — 4cf4cb4 [feature/trace-ui]
  - `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` — 0a77e73
    [claude/phase-75-email-code-login-5aad3b]. **Not marked prunable** by `git worktree list --porcelain` today.
    Not touched.
- `git status`: 14 modified files (functions/package-lock.json, functions/package.json, functions/src/index.ts,
  CustomerModal.tsx, LoginPage.tsx, CustomerCardView.tsx, AuthContext.tsx, CustomerDetailPage.tsx, SettingsPage.tsx,
  referenceStandardVariables.test.ts, customerService.ts, services/firebase.ts, forceUnits.ts, types/index.ts) and the
  untracked phase docs/tests/functions files from Phases 71–76 — the same set as at session start. This phase added
  only the two files above.
- node processes:
  - PID 41856 — `"C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev`
  - PID 38832 — `"node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"`
  - Nothing runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup` (the folder exists).
- Key file `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`: exists.
- firebase-admin 14.3.0 from the project's node_modules. Bucket `scs-lims.firebasestorage.app` (`.env`
  `VITE_FIREBASE_STORAGE_BUCKET`).

## Task 1 — Gate (read only)
Grep `\.(set|update|add|delete|create|batch|runTransaction|bulkWriter|recursiveDelete|save|deleteFiles)\(` on the
read scripts (`gate_read.cjs`, `find_missing.cjs`) before running: **no match** (grep exit code 1). The same grep on
`backup.cjs` and `readback.cjs`: no match. On `delete.cjs` it matched only `db.runTransaction(` (line 42) and
`tx.delete(ref, { lastUpdateTime })` (line 54).

- N_before = **317** (count aggregate and full id list agree).
- `system/customerIdSettings`: prefix CM, organizationPrefix CPN, customerTypePrefix CM, yearlyReset true,
  currentYear 2026, **currentSequence 316**; updateTime 2026-11-06T02:39:20.717Z.
- All 48 codes exist and lie in CM-26048 … CM-26315. All 48 names equal the 73A CREATE list. None had been edited
  since 73A (updateTime = createTime for all 48; created 2026-11-06 02:30:11Z … 02:39:12Z).
- Links checked per code: `jobs.customerCode` (no isDeleted filter), `customerInstruments.customerCode`,
  `serviceRequests.customerCode`, `listCollections()` on the customer doc, Storage prefix `customers/<code>/`.
  Extra: `customerId in [...]` on jobs / customerInstruments / serviceRequests — 0 / 0 / 0.
- Safety net: `db.listCollections()` returned 52 root collections. The 48 not covered above were queried with
  `customerCode in [...]` and `customerId in [...]` in chunks of 30 + 18. Hits (customerCode / customerId), no
  query errors:

| collection | customerCode hits | customerId hits |
|---|---|---|
| accessoriesList | 0 | 0 |
| audit-trail | 0 | 0 |
| auditLogs | 0 | 0 |
| calibrationMethodList | 0 | 0 |
| certificateLayoutEvents | 0 | 0 |
| certificateLayouts | 0 | 0 |
| certificateNumberAllocations | 0 | 0 |
| certificate_number_configs | 0 | 0 |
| dataRecordLayoutEvents | 0 | 0 |
| dataRecordLayouts | 0 | 0 |
| document_index | 0 | 0 |
| documents | 0 | 0 |
| equipment | 0 | 0 |
| equipmentControl | 0 | 0 |
| equipmentList | 0 | 0 |
| equipmentReportNumbers | 0 | 0 |
| forms_responses | 0 | 0 |
| jobLogs | 0 | 0 |
| jobNumberAllocations | 0 | 0 |
| jobShareTokens | 0 | 0 |
| loginCodes | 0 | 0 |
| manufacturerList | 0 | 0 |
| modelList | 0 | 0 |
| notifications | 0 | 0 |
| pdfTemplateArchive | 0 | 0 |
| pdfTemplateAudits | 0 | 0 |
| pdfTemplateVersions | 0 | 0 |
| pdf_templates | 0 | 0 |
| popupListHidden | 0 | 0 |
| recordNumberCounters | 0 | 0 |
| recorderTemplateActiveLocks | 0 | 0 |
| recorderTemplateVersions | 0 | 0 |
| recorderTemplates | 0 | 0 |
| records | 0 | 0 |
| report_templates | 0 | 0 |
| roles | 0 | 0 |
| settings | 0 | 0 |
| softwareNameList | 0 | 0 |
| spreadsheet_templates | 0 | 0 |
| staffLogs | 0 | 0 |
| system | 0 | 0 |
| template-audit | 0 | 0 |
| template-validation | 0 | 0 |
| templateValidations | 0 | 0 |
| templates | 0 | 0 |
| trainingRecords | 0 | 0 |
| unitList | 0 | 0 |
| users | 0 | 0 |

- Not searched: subcollections nested under other collections (e.g. under `jobs/{id}`).

| code | name | address (first 60 chars) | jobs | instruments | serviceRequests | subcollections | storage files | other hits | DELETE or SKIP (reason) |
|---|---|---|---|---|---|---|---|---|---|
| CM-26049 | GRAND SIAM COMPOSITES CO., LTD. (Branch 00002) | 88/7 ถนนทางหลวงระยอง-3191 ต.มาบตาพุด อ.เมืองระยอง จ.ระยอง 21 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26050 | โครงการวิจัยเพื่อการพัฒนามาตรฐานผลิตภัณฑ์ยางไทยปี2 | คณะวิทยาศาสตร์ มหาวิทยาลัยมหิดล 999 ถ.พุทธมณฑลสาย4 ต.ศาลายา  | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26055 | บริษัท ASIA DRINK CO.,LTD | 627,629 ถนนวานิช1 แขวงสัมพันธวงศ์ เขตสัมพันธวงศ์ กรุงเทพฯ 10 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26060 | BRILLANT ALLIANCE THAI GLOBAL LIMITED | 393 Moo.17 Bangsaothong Sub-District, Bangsaothong Districe, | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26061 | BODY FASHION(THAILAND)LTD. | 393 Moo.17 Tambol Bangsaothong,Amphur Bangsaothong,Samutprak | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26076 | DELTA UPSILON LABORATORY COMPANY LIMITED | 241/9 ซอยท่าข้าม 8 แขวงแสมดำ เขตบางขุนเทียน กรุงเทพฯ 10150 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26077 | EPES CARBIDE (THAILAND) CO.,LTD | 11/328 Moo.4 T.TAKHIAN TIA A.BANG LAMUNG CHONBURI 20150 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26085 | Geoplast Co.,Ltd | 77/172 Sinnsathorn Tower 38th Floor, Krungthonburi Road,Klon | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26087 | HENG RUAY DEE MACHINERY COMPANY LIMITED | 56/26 หมู่ที่ 5 ตำบลปลายบาง อำเภอบางกรวย จังหวัดนนทบุรี 1113 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26110 | M & K BANGKOK CO.,LTD | 2/11,Thosapolland 4 Buliding,Soi Bangna-Trad25, Bangna-Trad  | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26111 | MAXI POWER PLUS COMPANY LIMITED | 73,75 Chatuchot Rd.,Ao Ngoen, Sai Mai, Bangkok 10220 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26112 | MIEN TRUNG CEMENT ONE MEMBER COMPANY LIMITED | Land plots No. 278 +279, Map sheet No. 25, Nationa Highway 1 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26116 | ParexGroup Company Limited | 183 Regent House Building,Rajdamri Road, Lumpini Pathumwan,B | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26131 | Song Gianh Cement Joint Stock Company | Cuong Trung C Hamlet, Tuyen Hoa Commune, Quang Tri Province, | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26133 | TOTAL INNOLOGY CO.,LTD | 73/233 Moo.3,Tubma,Muang Rayong, Rayong,thailand 21000 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26135 | THAIMED BABY PRODUCTS CO.,LTD | 125 Moo.11,Tambol Banpru Amphur Hatyai , Songkhla Thailand 9 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26158 | YETI PRODUCTS (THAILAND) LIMITED | 108/1, Moo 1, A, SAEN PHUDAT, BAN PHO, 'CHACHOENGSAO 24140 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26160 | ZWICKROELL PTE LTD. | 18 Boon Lay Way๒06-105/106 TradeHub21 Singapore 609966 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26166 | K N D COMPANY LIMITED | 2/167 หมู่ที่1 ซอยแจ้งวัฒนะ ถ.แจ้งวัฒนะ แขวงทุ่งสองห้อง เขตห | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26184 | NA. WANGKAEW COMPANY LIMITED | 1028 หมู่ 2 ต.แม่ปะ อ.แม่สอด จ.ตาก 63110 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26191 | THAI BITUMEN COMPANY LIMITED | Tipco Tower 1, 118/1 Rama 6 Road, Phayathai District, Bangko | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26192 | บริษัท โทเทิ่ล อินโนโลยี จำกัด | 73/233 หมู่ที่ 3 ต.ทับมา อ.เมืองระยอง จ.ระยอง 21000 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26196 | TENSON CO., LTD. | 83/88 หมู่ที่ 6 ตำบลท่าทราย อำเภอเมืองสมุทรสาคร จังหวัดสมุทร | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26201 | BOUN WNGINEERING CO.,LTD. | 111/61 หมู่ที่ 3 ตำบลบางเมือง อำเภอสมุทรปราการ จังหวัดสมุทรป | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26207 | PENN ASIA COMPANY LIMITED | 468 ซ.คลองแค ม.2 ถ.เศรษฐกิจ อ้อมน้อย กระทุ่มแบน จ.สมุทรสาคร  | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26210 | P A C CONSTRUCTION COMPANY LIMITED | 121/5 หมู่4 ตำบลตะพง อำเภอเมือง จังหวัดระยอง 21000 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26212 | THAIPHATANASIN PIPE & FITTING CO.,LTD. | 19/49 ถ.สุขุมวิท ต.เนินพระ อ.เมืองระยอง จ.ระยอง 21150 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26232 | RAYCOL ASPHALT CO., LTD. | Tipco Tower 1, 118/1 Rama 6 Road, Phayathai District, Bangko | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26237 | LABOTECH COMPANY LIMITED | 1032/14 ชั้น 4 ถนนพระราม 4 แขวงทุ่งมหาเมฆ เขตสาทร กรุงเทพมหา | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26239 | POLYMER RESEARCH AND DEVELOPMENT COMPANY LIMITED | 121/168 หมู่ 11 ซ.ธนสิทธิ์ ถ.เทพารักษ์ ต.บางปลา อ.บางพลี จ.ส | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26242 | ศูนย์ควบคุมยางฉะเชิงเทรา | 99 หมู่ 4 ตำบลลาดกระทิง อำเภอสนามชัยเขต จังหวัดฉะเชิงเทรา 24 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26243 | ศูนย์ควบคุมยางหนองคาย | 209 หมู่ 8 ต.พระบาทนาสิงห์ อ.รัตนวาปี จ.หนองคาย 43120 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26244 | MATERIALS RESEARCH CENTER(MILD) CO., LTD. | 818/193 หมู่ 10 ตำบลในคลองบางปลากด อำเภอพระสมุทรเจดีย์ จังหว | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26249 | SIAM RESEARCH AND INNOVATION COMPANY LIMITED | 51 หมู่8 ตำบลทับกวาง อำเภอแก่งคอย จังหวัดสระบุรี 18260 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26251 | SUBSINEE INDUSTRY COMPANY LIMITED | 84/13 หมู่ที่3 ต.ท่าเสา อ.กระทุ่มแบน จ.สมุทรสาคร 74110 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26253 | Thai Industrial Standards Institute (TISI) | ถ.พระรามที่ 6 แขวงทุ่งพญาไท เขตราชเทวี กรุงเทพฯ 10140 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26254 | สถาบันวิจัยยางหนองคาย | 209 หมู่ 8 ต.พระบาทนาสิงห์ อ.รัตนวาปี จ.หนองคาย 43120 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26258 | SIAM KRAFT INDUSTRY COMPANY LIMITED | 99 หมู่ 6 ถนน แสงชุโต ตำบลวังศาลา อำเภอท่าม่วง จังหวัดกาญจนบ | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26261 | Bureau of Radiation and Medical Devices | 88/7 Bamrasnaradura, Tiwanon Rd., Talat Khwan Subdistrict, M | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26262 | ILIOS COMPANY LIMITED | 149 ถนนมหาราช ตำบลปากน้ำ อำเภอเมืองกระบี่ จังหวัดกระบี่ 8100 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26267 | INDEPENDENT SPEED COMPANY LIMITED | 5 ซ.สมเด็จเจ้าพระยา12 ถ.สมเด็จเจ้าพระยา แขวงสมเด็จเจ้าพระยา  | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26283 | ACCURATE ASIA CO., LTD. | 9/50 หมู่ 5 ตำบลคลองสอง อำเภอคลองสอง จังหวัดปทุมธานี 12120 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26292 | การวิจัยและนวัตกรรมสำหรับผลิตภัณฑ์ เครื่องมือทดสอบคุณภาพ | ห้องปฏิบัติการมาตรฐาน ISO/IEC 17025 เพื่อควบคุม คุณสมบัติและ | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26295 | โครงการพัฒนาวิชาการด้านพอลิเมอร์และวัสดุที่เกี่ยวข้อง | 50 ถ.งามวงศ์วาน แขวงลาดยาว เขตจตุจักร กรุงเทพ ฯ 10900 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26304 | ฝ่ายอุตสาหกรรมยาง การยางแห่งประเทศไทย | 50 ถ.พหลโยธิน แขวงลาดยาว เขตจตุจักร กรุงเทพฯ 10900 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26305 | ฝ่ายวิจัยและอุตสาหกรรมยาง การยางแห่งประเทศไทย | 50 ถ.พหลโยธิน แขวงลาดยาว เขตจตุจักร กรุงเทพฯ 10900 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26306 | POLYLAB ENGINEERING COMPANY LIMITED | 72/229 ซอยศาลาธรรมสพน์ 15 แขวงศาลาธรรมสพน์ เขตทวีวัฒนา กรุงเ | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |
| CM-26311 | Kasetsart University | 50 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร กรุงเทพฯ 10900 | 0 | 0 | 0 | 0 | 0 | 0 | DELETE |

**Totals: DELETE 48, SKIP 0.**

## Owner's confirmation
The owner replied: "confirm"

## Task 2 — Backup
- File: `C:\Users\seela\Desktop\LIMS-New\docs\completed\PHASE_73B_DELETED_CUSTOMERS_BACKUP.json`
  (83202 bytes). Backup time (UTC): **2026-11-10T09:49:35.298Z**.
- Entries: **48** (`{ id, path, data, createTime, updateTime }`; every Timestamp as
  `{ _seconds, _nanoseconds, iso }`). Top level also holds the Task 1 table (markdown + rows + totals), N_before and
  the `system/customerIdSettings` data/updateTime at backup time.
- Read-back from disk: 48 entries, all 48 codes present, each entry's `data` deep-equals a fresh `.get()` and its
  updateTime equals the fresh updateTime — **48 / 48 PASS**.

## Task 3 — Delete
- One transaction per code (`maxAttempts: 1`): `tx.get(customers/<code>)` must exist with updateTime equal to the
  backup; `tx.get(query.limit(1))` on jobs / customerInstruments / serviceRequests by customerCode must all be empty;
  then `tx.delete(customers/<code>, { lastUpdateTime })`. Before each transaction (reads only): no subcollection and
  no Storage file under `customers/<code>/`.
- **Deleted 48 / skipped 0 / failed 0.**
- First delete 2026-11-10T09:50:17.102Z (CM-26049), last 2026-11-10T09:50:37.006Z (CM-26311).
- Log: `C:\Users\seela\AppData\Local\Temp\claude\d957671e014b068b\a1ab2e50-2f87-402f-998c-d95906f86530\scratchpad\write_log.jsonl`
  (50 lines: start, 48 outcomes, end).

## Task 4 — Read-back (`.get()` only)
| Check | Result |
|---|---|
| a. Every deleted code: `customers/<code>` does not exist | 48 / 48 gone — **PASS** |
| b. Every SKIP code still exists, unchanged | no SKIP codes (0 / 0) — **PASS** |
| c. Count = N_before − deleted | 317 → **269** (317 − 48 = 269) — **PASS** |
| d. `system/customerIdSettings` unchanged | data identical, currentSequence **316**, updateTime still 2026-11-06T02:39:20.717Z — **PASS** |

## SKIP list
None.

## Facts in the prompt that turned out wrong / differed
- **Customer count before this phase was 317, not 318.** CM-26129 (Shin-Etsu Silicones(Thailand)Ltd, created by 73A
  from S-0010) was already gone before 73B; it is not one of the 48. Who deleted it, and when, was not checked. The
  prompt marked 318 as unverified, so this was not a STOP.
- The leftover worktree `claude/phase-75-email-code-login-5aad3b` is **not** shown as prunable today.
- All cited code locations were checked and are correct: customerService.ts:49, customerPortal.ts:202-204 and :207,
  types/index.ts:235 (Job.customerCode) and :394 (ServiceRequest.customerCode?), RecycleBinPage.tsx:75,
  customerInstrumentService.ts:36 and :73-76, firestoreOwnership.ts:122-131, config/firebase.ts:17;
  currentSequence 316 after 73A (PHASE_73A_RESULT.md:81).

## Still to do (owner)
- Open the Customers page: none of the 48 codes should appear; total should be 269.
- Settings "Next" customer number should still be CM-26316 (numbers are not reused).
