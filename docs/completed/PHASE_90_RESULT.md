# Phase 90 — RESULT: Pulse machines match report (read only)

Date: 2026-12-07. Model: Sonnet 5.5. Nothing was written to Firestore, Storage, `src/`, `functions/`, `scripts/`, `package.json` or `firestore.rules`. Nothing was committed. The CSV was not edited.

**Files made:** `docs/PHASE_90_PULSE_MATCH_REPORT.xlsx` (sheets *Accounts* 232 rows, *Machines* 515 rows), this file, and scratchpad files outside the repo (`C:\Users\seela\AppData\Local\Temp\claude\s\646792076952\scratchpad\`: `export_readonly.cjs`, `build.py`, `common.py`, `customers.json`, `instruments.json`, `jobs.json`, `stats.json`, `machines_out.json`). The xlsx was written with Python `openpyxl` 3.1.5 in the scratchpad; no dependency was added.

## 1. Pre-work output

- Working folder: `C:\Users\seela\Desktop\LIMS-New`. `git branch`: current `feature/trace-ui` (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module, feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master, recovery-before-20251128-113145, recovery/20251128-115142).
- `git worktree list`: `C:/Users/seela/Desktop/LIMS-New` (f78d7d6 [feature/trace-ui]); `C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b` (0a77e73, detached HEAD). The second one is the leftover Phase 75 worktree; I did not touch it.
- `git status`: 205 changed/untracked entries before my work (old uncommitted phases; many tracked-file edits). My only addition is `docs/PHASE_90_PULSE_MATCH_REPORT.xlsx` (+ this RESULT). `docs/PHASE_90_PROMPT_PULSE_MATCH_REPORT.md` and `docs/PHASE_90_PULSE_MACHINES.csv` were already untracked.
- node processes: `npm run dev` (PID 40700) and `node C:\Users\seela\Desktop\LIMS-New\node_modules\vite\bin\vite.js` (PID 43080) — the dev server runs from the main project folder. The other node processes are the PDF-viewer MCP server (from `C:\Users\seela\AppData\Local\npm-cache\_npx\...`). Nothing runs from `LIMS-New-Backup` (the folder exists nested inside the project, but no process uses it).

## 2. Task 1 — gate

**CSV (UTF-8 BOM):** 12 columns, 515 data rows, 232 distinct Technical Account values, 73 rows with empty Serial No. — all match the gate.

**Read-only export** (`export_readonly.cjs`, firebase-admin from the project's node_modules, key `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`). The only Firestore calls in the script are these three `.get()` reads:
```
db.collection('customers').get()
db.collection('customerInstruments').get()
db.collection('jobs').select('jobId','customerCode','customerName','status','isDeleted','createdAt','equipment').get()
```
Proof of no write calls — before running, I searched the script with `grep -n -E "\.(set|update|add|delete|create|commit|batch|runTransaction|bulkWriter|recursiveDelete)\(|runTransaction|transaction"` → **no matches** (exit 1), both before the first run and after fixing the `firebase-admin/app` import. (The first run failed before any Firestore call: `admin.credential` is undefined in firebase-admin 14; I switched to `firebase-admin/app` + `firebase-admin/firestore`.)

**Counts read:**

| What | Number |
|---|---|
| Customers (`customers`) | 271 |
| Stored instruments (`customerInstruments`) | 7 |
| Jobs read (`jobs`) | 56 (of which 6 have `isDeleted: true`) |
| Job items (job `equipment[]`) | 162 |
| Job items with a Serial No. | 151 |
| Job items that `buildEquipmentRows` would turn into rows (not deleted/Void/Superseded job; valid calibration date or job Completed) | 147 |

**Real field names:**

- **Customer number = the Firestore document id** (`customers/CM-26032`). `customerService.ts:49` sets `customerCode: doc.id`. A stored field `customerCode` exists on only **1 of 271** customer documents (CM-25010); `customerId` on 3. Do not read `customerCode` from the document data — use the id. **Customer name = `name`** (also `contact`, `address`, `email`, `phone`, `officePhone`, `taxId`, `createdAt`, `updatedAt`). None has `isDeleted` or `isActive: false`.
- **Stored instrument** (`toInstrument`, `customerInstrumentService.ts:42`): `customerCode, serialNumber, serialKey, name, dossierNo, dossierKey, assetTag, manufacturer, model, type, location, softwareName, softwareVersion` (+ `createdAt/By`, `updatedAt/By`, `photos`). All 13 names in the prompt are correct and all 7 documents carry them. `customerCode` of each instrument is a customer document id.
- **Jobs** (`collection('jobs')`, `jobService.ts`): `jobId` (display number, e.g. SCS-CAL-26019), `customerCode` (a customer id; `''` on 3 jobs), `customerName`, `status`, `isDeleted`, `createdAt`, `equipment[]` items with `name, serialNumber, calibrationDate, manufacturer, model` (and `assetTag, machineLocation`; not read).
- `serialKeyOf` = `str(x).trim().toUpperCase()` (`customerEquipmentHistory.ts:138-140`); `dossierKeyOf` = same (`customerInstrumentList.ts:66`). Both applied exactly (Python helper strips the same whitespace set incl. U+00A0/U+FEFF).

## 3. Task 2 — accounts (232)

| Group | Accounts | Machine rows |
|---|---|---|
| A Exact | 18 | 52 |
| B Near — confirm | 141 | 336 |
| C No LIMS customer | 73 | 127 |
| **Total** | **232** | **515** |

**How candidates were found (group B).** Rules are fixed, so the owner can re-run them; listed per account in sheet *Accounts*, strongest first. The first is the 'top candidate' used for the provisional machine check:

1. equal after ignoring case, punctuation and legal suffixes (Co.,Ltd / Company Limited / Limited / Ltd / Public Company Limited / PCL / Corporation / Corp / (Thailand) / (Public)) — 65 accounts have this as their best candidate;
2. same words after also dropping Co/Ltd/Public/Thailand/Thai/The — 24;
3. one name's words contain the other's (e.g. a Faculty or Branch of the Pulse name) — 29;
4. similar spelling (similarity ≥ 0.85, e.g. *Devopment/Development*, *Union Pioneer/Pionner*, *Salee Color/Colour*) — 12;
5. only when nothing stronger exists: shares one rare, non-generic word (e.g. *CCL*, *Cyklop*, *PTT*, *TPI*, *Rajamangala*, *Watana*) — 11. Weak; "when unsure choose B" was applied, so expect some to be answered Skip.

Group A was decided on the P4 rule only (exact after U+00A0→space, collapse spaces, trim): 18 accounts, each matches exactly one LIMS customer. No account was exact against two customers.

Group C contains the account with an **empty** Technical Account (1 machine row; that row also has an empty Commercial Account) and accounts such as the ZwickRoell Pte. Ltd. offices (no LIMS customer of that name; the weak tier's "office" hit was removed as generic).

Accounts whose top candidates tie (provisional uses the lower code, flagged in the *Note* column): Pandora production co.Ltd; The Siam Cement (Kaeng Khoi) CO., LTD..

**LIMS customers pointed to by more than one Pulse account (19 customers)** — A and B top candidates; listed in the *Note* column of sheet *Accounts*. Several are real duplicates in Pulse (spelling variants of one customer), some are false B candidates the owner should answer Skip:

- CM-26051 ← AMPACET (Thailand) CO., LTD | Ampacet (Thailand) Company Ltd
- CM-26211 ← Freetex Elastic Co., Ltd | Freetex Elastic Fabric Factory Co., Ltd
- CM-25004 ← INEOS Styrolution (Thailand) Co., Ltd. | Styrolution (Thailand) Co., Ltd.
- CM-26269 ← Iron & Steel Institute of Thailand Co., LTD. | Iron Steel Institute
- CM-26223 ← King Mongkut's University of Technology North Bangkok (KMUTNB) | King Mongkut's University of Technology North Bangkok (KMUTNB) Rayong campus
- CM-26145 ← M E P Technical Center Asia Ltd. | UBE Technical Center (Asia) Limited (UTCA)
- CM-26155 ← Nordson XALOY Asia (Thailand) Ltd. | Xaloy Asia (Thailand) Limited
- CM-26048 ← PTT Global Chemical Public Co., LTD. | PTT Public Company Ltd PTT Research & Technology
- CM-26220 ← Rajamangala University of Technology Isan | Rajamangala University of Technology Krungthep | Rajamangala University of Technology Rattanakosin (Wang Klai Kangwon Campus) | Rajamangala University of Technology Srivijaya
- CM-26122 ← Rehau Co., Ltd | REHAU LIMITED
- CM-26119 ← Robert Bosch Automotive Technologies (Thailand) Co., Ltd | Robert Bosch Automotive Technologies (Thailand) Co., Ltd.
- CM-26289 ← Schaeffler (Thailand) Co., Ltd | Schaeffler Manufacturing (Thailand) Co., Ltd.
- CM-26205 ← Siam Cement (Lampang) Co., Ltd | THE SIAM CEMENT (LAMPANG) CO., LTD.
- CM-25010 ← Sony Device Technology (Thailand) Co. LTD. | SONY TECHNOLOGY (THAILAND) CO., LTD.
- CM-26022 ← Thai Petrochemical Industry Public Company Ltd. (TPI) TPI Tower 8th Floor | TPI Polene Public Co., LTD.
- CM-26263 ← Thailand Automotive Institute | Thailand Automotive Institute (BANG POO OFFICE)
- CM-26203 ← Thailand Institute of Scientific and Technological Research (TISTR), [Khlong Luang] | The Siam Cement (Ta Luang) Co., Ltd. (Factory Khaowong)
- CM-26021 ← THAIMED BABYPRODUCTS CO., LTD. | Thaimed Hightech Co., Ltd.
- CM-26138 ← The Siam Industrial Wire Co., Ltd. | The Siam Industrial Wire Company

## 4. Task 3 — machines (515)

| Class | Rows | of which A | B (provisional) | C (no customer) |
|---|---|---|---|---|
| 1 Already in register | 4 | 1 | 3 | 0 |
| 2 In old jobs only | 19 | 5 | 14 | 0 |
| 3 New | 419 | 42 | 276 | 101 |
| 4 No Serial | 73 | 4 | 43 | 26 |
| **Total** | **515** | **52** | **336** | **127** |

*Interpretation:* group C machines have no LIMS customer, so by definition nothing is stored or in jobs for them: they are class 3 (with serial) or class 4 "New (no serial)". This is what lets the classes add up to 515.

- **Class 4 "possible same machine — owner confirm": 0 rows.** Each of the 73 no-serial rows was compared with the stored instruments and job-known serials of its customer (Name/Model containing Pulse Machine Name or Machine Type, case-insensitive, and the reverse for LIMS values ≥ 4 characters). Only 7 of these rows have a customer with anything in LIMS; none matched (the LIMS names are "Universal Testing Machine" (6 of the 7 stored instruments; the 7th is "Linear testing system 10 kN"), so Pulse names such as ToniPRAX or 10kN ProLine never occur in them). All 73 are therefore "New (no serial)".
- **Class 1 rows (4):** 4 rows have a LIMS value that differs from the Pulse value; **0 rows** have a LIMS-empty field that the Pulse value would fill (Software and Software Version are already set in LIMS where Pulse has them). See the next section.

**Flags** (rows may have more than one; sheet *Machines*, column *Flags (5-7)*):

| Flag | Rows |
|---|---|
| 5 Serial elsewhere | 8 |
| 6 Dossier clash | 2 |
| 7 Duplicate inside Pulse | 2 |

- Flag 5 (8 rows): e.g. Dossier 493634 and 708957 (Pulse account BADER(ASIA)) — the same serial is a stored instrument / job item of CM-26032 *Bader International GmbH*; 740295 (MTEC) also appears in a job of CM-26043; 732721 and 860255 (Mahidol University) appear in jobs of CM-26264 and CM-26024; 743661 in a job of CM-26042; 453436 (SCS Instruments) in jobs of CM-26033; 730343 (SGS, group C) in a job of CM-26019 *SGF*.
- Flag 6 (2 rows): Dossier 493634 (serial 154688) equals the dossier of stored instrument CM-26032 serial 154688 (same machine as flag 5 above — Pulse says it belongs to BADER(ASIA), LIMS has it under Bader International GmbH); Dossier 704963 (Pulse account PTT Global Chemical Public Co., LTD., serial 187559) equals the dossier of CM-26030's stored instrument, whose serial is `187559/2009` — probably the same machine written with a different serial, and CM-26030 is *PTT Global Chemical … Branch 13 (GC13)*, not the top candidate CM-26048. Owner to decide.
- Flag 7 (2 rows): Dossiers F115153 and F118179 carry the same serial under two different accounts (both rows are Not In Use = Yes). No account has the same serial twice, and no Dossier No. appears twice in the 515 rows (0 empty Dossier values).

**Missing required labels after import** (P1 values only; for the 4 class-1 rows the existing LIMS values count as present, since P5 keeps them):

| Required label | Rows empty after import |
|---|---|
| Machine/Equipment Name | 0 |
| Dossier No. | 0 |
| Serial No. | 73 |
| Manufacturer | 22 |
| Model | 27 |
| Location | 511 (all rows except the 4 class-1 rows, which already have a Location in LIMS) |

So no machine can be saved through the app's own rules without further input: Location is empty for 511 rows, and 73/22/27 rows also lack Serial/Manufacturer/Model.

## 5. Does the app accept an instrument with an empty Serial No.?

Read only, nothing changed:
- `saveCustomerInstrument` (`customerInstrumentService.ts:130`) validates nothing: called with an empty Serial No. it would write a document with `serialNumber: ''` and `serialKey: ''` (`addDoc`).
- Every screen that calls it checks the required fields first with `missingRequiredFields`, and Serial No. is one of them: the register modal on the customer page (`RegisterInstrumentModal.tsx:64`, opened from `CustomerDetailPage.tsx:354`), the job-form pick pop-up (`InstrumentPickPopup.tsx`, same check before `:116`) and the edit page (`CustomerInstrumentPage.tsx:166`, where Serial No. is read-only, `:184`). So **through the app an instrument cannot be saved without a Serial No.**; only a script could do it.
- A stored instrument with an empty key would be invisible anyway: `buildInstrumentList` skips empty keys (`customerInstrumentList.ts:159`), `registerOnlyCustomerCodes` skips them (`:216`), and the item page is looked up by `serialKey` in the route (`App.tsx:145`), so it cannot be opened. Its Dossier No. would still be seen by `findInstrumentByDossierKey`.
- Conclusion: the 73 no-serial Pulse machines cannot be created in the register by the app's own rules, and an import script that stored them would create entries the app can neither show nor edit. They need an owner ruling before 90A (for example: add a Serial No. in Pulse, or give them a placeholder serial).

## 6. Pulse values (not normalised)

**Manufacturer** (distinct 17, 22 empty):

- ZwickRoell GmbH & Co. KG — 407
- Toni Technik — 26
- EMCO-TEST Prüfmaschinen GmbH — 24
- '' — 22
- ZwickRoell Testing Systems GmbH — 11
- Instron — 8
- Roell Amsler — 5
- Lloyd Instruments — 2
- Roell & Korthaus — 2
- Schenck — 1
- Zwick Roell Group — 1
- Controls Testing Equipment Ltd — 1
- UTEST Material Testing Equipment — 1
- Galileo durometria — 1
- Chun Yen Testing Machines Co., Ltd — 1
- ZwickRoell Testing Systems Co. Ltd. — 1
- Schenck-Trebel — 1

**Software** (distinct 6):

- testXpert III — 182
- (empty) — 158
- testXpert II — 98
- testXpert — 69
- testXpert R — 7
- DYP-DOS — 1

**Software Version**: 51 distinct values (164 empty); most frequent: 1.51 ×34, 3.71 ×34, 1.9 ×30, 1.91 ×25, 1.7 ×19, 1.6 ×18, 1.8 ×14.

**Not In Use** (not imported): Yes 134, No 47, empty 334. The 134 "Yes" rows are marked in the *Note* column; the report does not exclude them.

## 7. Things in the prompt that are wrong or need the owner's attention

1. **"Customer number" is not a field.** The customer number (CM-xxxxx) is the document id; `customerCode` is stored in only 1 of 271 documents. Any import or lookup must use the id. (The prompt said the name field was unverified: it is `name`.)
2. **P1 mapping versus how existing instruments were entered.** In 3 of the 4 class-1 rows, the Pulse *Machine Name* (`TMZ005/TH2S`, `2.5kN Zwicki`, `10kN Allround table-top`) equals, or differs only in a space/hyphen from, the LIMS **Type** field (manufacturer's type code), while the LIMS **Name** is "Universal Testing Machine" and the LIMS **Model** is the short code (Z005, Z010, Z2.5). Pulse *Machine Type* is a descriptive text ("Universal testing system static") and Pulse *Manufacturer* is "ZwickRoell GmbH & Co. KG" versus LIMS "Zwick/Roell". Applying P1 as written gives different content from the 7 instruments already in LIMS (and leaves Type empty). The report lists these as "Differs — LIMS kept"; the owner should confirm P1 before 90A.
3. **232 "distinct Technical Account values" includes one empty value** (1 machine row), which is in group C.
4. **Classes must add to 515, but group C has no customer.** Handled as class 3 / class 4 by definition (see section 4).
5. **Line numbers:** `toInstrument` is at `customerInstrumentService.ts:42` (prompt: ~56); `serialKeyOf` is at `customerEquipmentHistory.ts:138-140` and `buildEquipmentRows` at `:148` (prompt: ":140" for `buildEquipmentRows`). The prompt already says line numbers may have moved.
6. **Job coverage is small:** only 56 jobs and 7 stored instruments exist. Two jobs (CM-26014, CM-26017) carry a customer code that is no longer in `customers` (likely the Phase 73B deletions), and 3 jobs have no customer code; those are not matched to any customer (they are keyed by typed name in the app). `customers` has 271 documents; after Phase 73B my notes recorded 269 — 2 more now (not investigated).
7. **Job-known serials** follow `buildEquipmentRows` exactly: Void/Superseded/deleted jobs and undated items of non-Completed jobs are not counted. Serial matches in those excluded items are mentioned in the *Note* column (one case: Dossier 742699, a deleted job).
8. Group B is deliberately generous (rule 5 and tier 4 bring in false candidates, e.g. Rajamangala University of Technology Isan/Krungthep/Srivijaya → Lanna; Ministry of Energy is *not* a candidate any more). Machine classes for B rows are **provisional** and marked so in the *Class* column.

## 8. What the owner does next

Fill *Owner decision* for every group B account (CM-xxxxx or Skip), then for machine rows with a Flag 5/6/7, a "Differs — LIMS kept" entry, or class 4 rows once the empty-serial question (section 5) is answered. Import is the later phase 90A.

