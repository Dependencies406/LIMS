# Phase 90A — RESULT: Pulse machines imported into the customer instrument register

Done 2026-12-07 by Claude Code (Opus 5.5). **256 instruments written to `customerInstruments` in one batch;
read back 263 documents (7 + 256); every written field matches the plan; the 7 old documents are unchanged.**
Owner rulings in this session: `createdBy`/`updatedBy` = marker `pulse-import-phase-90a` (ruling C, see 2.1);
"OK" to write typed after the dry run.

## 1. Pre-work output

```
git branch          -> * feature/trace-ui  (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                       feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                       recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list   -> C:/Users/seela/Desktop/LIMS-New                                                     f78d7d6 [feature/trace-ui]
                       C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status          -> 213 changed/untracked entries (uncommitted work of earlier phases; not touched)
node.exe processes  -> PID 40700 "C:\Program Files\nodejs\node.exe" ".../npm/bin/npm-cli.js" run dev
                       PID 43080 "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
                       5 pairs of PDF-viewer MCP helpers (npx @modelcontextprotocol/server-pdf, from the npm cache)
netstat :5173       -> [::1]:5173 LISTENING PID 43080
```
Dev server (vite) runs from `C:\Users\seela\Desktop\LIMS-New`. Nothing runs from LIMS-New-Backup. Branch as expected.
The phase-75 worktree is the known leftover (not touched).

## 2. Task 1 findings

### 2.1 Document shape written by the app (`src/services/customerInstrumentService.ts`)
- `saveCustomerInstrument` (:130) builds `data` (:135-151) with the 13 fields, each trimmed: `customerCode` (:136),
  `serialNumber` (:137), `serialKey: serialKeyOf(serialNumber)` (:138), `name` (:139), `dossierNo` (:140),
  `dossierKey: dossierKeyOf(dossierNo)` (:141), `assetTag`, `manufacturer`, `model`, `type`, `location`,
  `softwareName`, `softwareVersion` (:142-148), plus `updatedAt: serverTimestamp()` (:149), `updatedBy: uid` (:150).
- A new instrument is written with `addDoc` (:157) as `{...data, createdAt: serverTimestamp(), createdBy: uid}`
  (:158-160). 17 fields in all. **No `photos` field** on create (photos are added later by `addInstrumentPhoto`).
- Timestamp kind: Firestore server timestamp (stored as a Timestamp). The import used the Admin SDK's
  `FieldValue.serverTimestamp()` — read back as `Timestamp`.
- **`createdBy`/`updatedBy` hold the signed-in user's uid** (`const uid = auth.currentUser?.uid ?? ''`, :134), not a
  display name. Per the prompt I stopped and gave options: A `''`, B the owner's uid, C a marker string. No instrument
  screen shows `createdBy`/`updatedBy` (search of the instrument files: only instrument *log entries* show a name, via
  `userName(entry.createdBy)` at `InstrumentLogEntryPage.tsx:214`). **Owner ruled C: `pulse-import-phase-90a`.**

### 2.2 Merge check (`src/services/customerInstrumentList.ts`, `buildInstrumentList`)
- Job rows are kept only for this customer (:139) and grouped by `serialKeyOf(row.serialNumber)` (:145).
- Stored instruments of this customer are grouped by `serialKey || serialKeyOf(serialNumber)` (:157-159).
- One item per key in the union of both (:162); the stored instrument and the job rows of the same key go into the same
  item (:165-167). So a stored instrument and a job item with the same serial under the same customer are **one entry**
  — passed. The stored values are shown in place of the job values (:168).
- Data check (in the script): all 7 class-2 machines have their job items under the **same** customer as the plan, so
  each shows as one entry: 735608 (CM-26011, SCS-CAL-26006), 727607 (CM-26015, SCS-CAL-26011), 728410 (CM-26021,
  SCS-CAL-26017), 601349 / serial 156354 (CM-26023, SCS-CAL-26019), 728519 (CM-26026, SCS-CAL-26023), 727345 (CM-26043,
  SCS-CAL-26052), 738236 (CM-26045, SCS-CAL-26048). No other planned serial is in any job.

### 2.3 Read-only proof
Same search as Phase 90, on `plan_check.cjs` before running and on `readback.cjs`:
```
grep -n -E "\.(set|update|add|delete|create|commit|batch|runTransaction|bulkWriter|recursiveDelete)\(|runTransaction|transaction" plan_check.cjs
grep exit 1   (no matches)
grep ... readback.cjs
grep exit 1   (no matches)
```
Firestore calls in `plan_check.cjs`: `collection('customers').get()`, `collection('customerInstruments').get()`,
`collection('jobs').select('jobId','customerCode','isDeleted','status','equipment').get()`.
The only write calls are in `write_import.cjs` (`batch.create`, `batch.commit`), run once after the owner's OK.

Firestore read before the write: customers 271, customerInstruments 7, jobs 56, job items 162.

## 3. Plan counts (docs/PHASE_90A_IMPORT_PLAN.csv — 256 rows, all "OK")

| | |
|---|---|
| Rows | 256 |
| Customers | 104 |
| Class | 3: 225 · 4 (no serial, Serial No. = Dossier No.): 24 · 2 (job-known): 7 |
| Class label as in the sheet | 3 New (provisional) 193 · 3 New 32 · 4 … (provisional) 22 · 4 … 2 · 2 … (provisional) 6 · 2 … 1 |
| Manufacturer | Zwick/Roell 218 · Toni Technik 12 · EMCO-TEST Prüfmaschinen GmbH 10 · Instron 6 · Roell Amsler 1 · empty 9 |

Per Name:

| Name | Machines |
|---|---|
| Universal Testing Machine | 131 |
| Melt Flow Indexer | 50 |
| Pendulum Impact Tester | 27 |
| Compression Testing Machine | 10 |
| Cement Testing Instrument | 7 |
| Creep Testing Machine | 6 |
| Hardness Tester | 5 |
| Rockwell Hardness Tester | 4 |
| Vickers Hardness Tester | 4 |
| Dynamic Testing Machine | 3 |
| Drop Weight Tester | 2 |
| Universal Hardness Tester | 2 |
| Automated Testing System | 1 |
| Flexural Testing Machine | 1 |
| Portable Hardness Tester | 1 |
| Linear Testing System | 1 |
| HDT/Vicat Tester | 1 |

Checks applied to every row (all passed): customer id exists; no stored instrument of that customer with the same
serialKey; no stored instrument anywhere with the same dossierKey; no serialKey or dossierKey twice in the plan; serial
not empty; no job item with that serial under another customer; class 2 has a job item. Trimming changed no value.

Excluded (259 of 515), by reason (a row may have several): Not In Use 104 · Not In Use + group C 28 · group C 94 ·
account Skip 14 · Not In Use + account Skip 1 · machine Skip 5 · class 1: 3 · Not In Use + class 1: 1 ·
Others UZ 4 · Others UZ + group C 5.

### 3.1 The 4 Others UZ machines left out (add by hand)

| Dossier | Pulse account | Class |
|---|---|---|
| 435594 | SCS Instruments Co. Ltd. | 4 No Serial (provisional) |
| 453932 | ECCO (Thailand) Co., Ltd | 4 No Serial (provisional) |
| 309428 | Mahidol University | 3 New (provisional) |
| 163944 | IRPC Public Co. Ltd. | 3 New (provisional) |

(The CSV has 9 Others UZ rows; the other 5 — 434694, 617922, 10/921101, 308724, 326810 — are group C accounts and would
not be imported anyway.)

## 4. Task 2 — write

```
node write_import.cjs inputs.json plan_reviewed.json
fresh read: {"customers":271,"instruments":7,"jobs":56,"jobItems":162}
fresh checks: 256 rows, all OK, identical to the reviewed plan
batch committed: 256 writes, commit time 2026-12-07T06:48:20.135Z
docId column written to C:/Users/seela/Desktop/LIMS-New/docs/PHASE_90A_IMPORT_PLAN.csv
```
Before writing, the script re-ran every Task 1 check on a fresh read and compared all 13 fields of the fresh plan with
the plan the owner reviewed (`plan_reviewed.json`, the one behind the CSV); any difference would have stopped it.
One `WriteBatch` of 256 `create()` on auto ids (`collection.doc()`), so all-or-nothing, and `create` cannot overwrite.

### 4.1 Read-back
```
customerInstruments count: 263 (= 7 + 256)
new documents compared: 256, with differences: 0
sample createdAt: 2026-12-07T06:48:19.493Z kind: Timestamp
old 3YCyjRexJ95Mis1BtHp4 CM-26032 serial 154688: data identical, updateTime unchanged (2026-11-04T07:36:34.949Z|949383000)
old EapiURU70brQiHuCSD8z CM-26317 serial 740295: data identical, updateTime unchanged (2026-11-17T10:03:55.260Z|260421000)
old HTsZuxd718Ob6cURodqG CM-26030 serial 187559/2009: data identical, updateTime unchanged (2026-11-04T05:48:08.982Z|981875000)
old PIst9cS5hCDQ1tPGM98C CM-26029 serial 215511/2013: data identical, updateTime unchanged (2026-11-26T03:55:48.287Z|287434000)
old dD2UtmzTMD8XJ6cF9JEz CM-26034 serial 730718: data identical, updateTime unchanged (2026-11-16T06:55:02.190Z|190016000)
old mZecmMLvTJmZrjMFyeNW CM-26034 serial 730720: data identical, updateTime unchanged (2026-11-16T06:52:32.501Z|500737000)
old v1pzHYeQmNRk8xI4EayQ CM-26043 serial 149379: data identical, updateTime unchanged (2026-11-05T02:40:20.103Z|103428000)
pre-existing unchanged: 7 of 7
documents neither old nor written: 0
plan csv rows 256, docIds 256 (distinct)
```
Per new document: exactly the 17 fields of 2.1 (no others), the 13 values equal to the plan, `createdBy` = `updatedBy`
= `pulse-import-phase-90a`, `createdAt`/`updatedAt` are Timestamps. Old 7: full data JSON equal to the copy read in
Task 1, and Firestore `updateTime` unchanged.

## 5. New instruments per customer

| Customer | Name | New |
|---|---|---|
| CM-25001 | IRPC PUBLIC COMPANY LIMITED (QC 1) | 14 |
| CM-25002 | ADIENT & SUMMIT CORPORATION COMPANY LIMITED | 3 |
| CM-25003 | COVESTRO (THAILAND) COMPANY LIMITED (MAP TA PHUT SITE) | 10 |
| CM-25004 | INEOS STYROLUTION (THAILAND) COMPANY LIMITED | 6 |
| CM-25005 | GRAND SIAM COMPOSITES COMPANY LIMITED | 4 |
| CM-25006 | PTTGC Branch 13 (GC13): Innoplus Solution Center | 1 |
| CM-25007 | SCS INSTRUMENTS COMPANY LIMITED | 17 |
| CM-25010 | SONY DEVICE TECHNOLOGY (THAILAND) COMPANY LIMITED | 3 |
| CM-25011 | SCG Packaging Public Company Limited | 1 |
| CM-26001 | NIPRO (THAILAND) CORPORATION LIMITED | 7 |
| CM-26002 | Huhtamaki (Thailand) Limited | 1 |
| CM-26003 | UNITED FABRIC COMPANY LIMITED | 1 |
| CM-26011 | METALLURGY AND MATERIALS SCIENCE RESEARCH INSTITUTE | 2 |
| CM-26012 | CARDINAL HEALTH 222 (THAILAND) LIMITED | 2 |
| CM-26015 | Interhides Public Company Limited | 1 |
| CM-26016 | ECCO (Thailand) Company Limited | 4 |
| CM-26018 | King Mongkut’s University of Technology Thonburi | 2 |
| CM-26021 | Thaimed Hightech Co.,LTD | 1 |
| CM-26022 | TPI POLENE PUBLIC COMPANY LIMITED | 1 |
| CM-26023 | BADER (ASIA) COMPANY LIMITED | 1 |
| CM-26026 | PANDORA PRODUCTION COMPANY LIMITED | 2 |
| CM-26028 | CCL Lable (Thai) Ltd. (Branch No.0003) | 1 |
| CM-26029 | BST Specialty Company Limited | 1 |
| CM-26031 | Union Pionner Public Company Limited | 2 |
| CM-26033 | THAI POLYCARBONATE COMPANY LIMITED | 1 |
| CM-26034 | Continental Tyres (Thailand) Company Limited | 2 |
| CM-26043 | Department of Science Service | 13 |
| CM-26044 | MACDERMID (THAILAND) LTD. | 1 |
| CM-26045 | Avient Colorants(Thailand) Ltd | 2 |
| CM-26048 | PTT Global Chemical Public Company Limited | 5 |
| CM-26051 | Ampacet (Thailand) Co.,Ltd | 3 |
| CM-26052 | Abatek(Asia)Public Company | 3 |
| CM-26058 | Bangkok Synthetics Co.,Ltd | 2 |
| CM-26059 | BASF (Thai) Limited | 2 |
| CM-26064 | BOSTIK (THAILAND) CO.,LTD | 1 |
| CM-26066 | Celestica (Thailand) Limited | 1 |
| CM-26067 | Clariant (Thailand) Ltd. | 1 |
| CM-26070 | CHROMALLY(THAILAND)LTD | 1 |
| CM-26073 | DTS Draexlmaier Automotive Systems (Thailand) Co.,Ltd | 2 |
| CM-26078 | ELECTROVAC (THAILAND) CO.,LTD | 1 |
| CM-26097 | Kloeckner Pentaplast (Thailand) Ltd. | 3 |
| CM-26100 | Leistritz (Thailand) Ltd. | 3 |
| CM-26105 | Michelin Siam Co.,Ltd | 2 |
| CM-26107 | MAGOTTEAUX CO.,LTD | 1 |
| CM-26113 | Meyer Seals Asia Ltd. | 1 |
| CM-26115 | Pioneer Elastic(Thailand)Co.,Ltd. | 1 |
| CM-26117 | POSCO-THAINOX PUBLIC COMPANY LIMITED | 1 |
| CM-26119 | Robert Bosch Automotive Technologies(Thailand)Co.,Ltd. | 2 |
| CM-26120 | RIKEN(THAILAND)CO.,LTD | 1 |
| CM-26122 | REHAU LTD. | 2 |
| CM-26125 | SEFAR (THAILAND) CO.,LTD | 1 |
| CM-26134 | THAI TAKEDA LACE CO.,LTD | 1 |
| CM-26136 | TPN FlexPak Co.,Ltd | 1 |
| CM-26137 | Tetra Pak(Thailand)Limited | 2 |
| CM-26138 | THE SIAM INDUSTRIAL WIRE COMPANY LIMITED | 2 |
| CM-26140 | TRW Steering and Suspension Co.,Ltd. | 1 |
| CM-26142 | THAI SUMMIT HARNESS PUBLIC COMPANY LIMITED | 1 |
| CM-26145 | UBE TECHNICAL CENTER (ASIA) LIMITED | 1 |
| CM-26155 | Xaloy Asia(Thailand)Limited | 4 |
| CM-26156 | XING DA STEEL CORD (THAILAND) CO.,LTD. | 4 |
| CM-26157 | Yanfeng (Thailand) Co.,Ltd. | 1 |
| CM-26165 | Faculty of Science and Technology, Thammasat University | 2 |
| CM-26170 | Faculty of Science, Naresuan University | 1 |
| CM-26177 | SEKAI COLOR COMPANY LIMITED. | 3 |
| CM-26179 | SABINA FAREAST COMPANY LIMITED | 1 |
| CM-26183 | CNP PLASTIC INDUSTRIES CO.,LTD. | 1 |
| CM-26185 | THAI POLYACETAL CO., LTD. | 1 |
| CM-26186 | THAI TAFFETA COMPANY LIMITED | 1 |
| CM-26187 | THAI POLYETHYLENE COMPANY LIMITED | 5 |
| CM-26189 | TIPCO ASPHALT PUBLIC COMPANY LIMITED | 4 |
| CM-26190 | THAI GOWGAI GROUP | 1 |
| CM-26194 | THAI WACOAL PUBLIC COMPANY LIMITED | 2 |
| CM-26195 | THAI SUMMIT AUTOMOTIVE COMPANY LIMITED | 1 |
| CM-26202 | SIAM CITY CEMENT PUBLIC COMPANY LIMITED | 7 |
| CM-26203 | THE SIAM CEMENT (TA LUANG) COMPANY LIMITED | 1 |
| CM-26205 | THE SIAM CEMENT (LAMPANG) CO., LTD. | 2 |
| CM-26206 | THE SIAM CEMENT (THUNG SONG) COMPANY LIMITED | 1 |
| CM-26211 | FREETEX ELASTIC FABRIC FACTORY CO., LTD. | 2 |
| CM-26217 | MERICK POLYMERS COMPANY LIMITED | 1 |
| CM-26223 | King Mongkut's University of Technology North Bangkok | 4 |
| CM-26227 | UNIQUE PLASTIC INDUSTRY CO., LTD. | 1 |
| CM-26233 | RUEY TAY FIBRE INDUSTRY (THAILAND) CO., LTD. | 1 |
| CM-26236 | LUCKY STAR WEAVING CO., LTD. | 1 |
| CM-26246 | National Institute of Metrology (Thailand) | 6 |
| CM-26248 | SAHAVIRIYA STEEL INDUSTRIES PUBLIC COMPANY LIMITED | 1 |
| CM-26250 | Pathumwan Institute of Technology | 2 |
| CM-26260 | Geo-Informatics and Space Technology Development Agency | 1 |
| CM-26263 | Thailand Automotive Institute | 2 |
| CM-26264 | Plastics Institute of Thailand | 2 |
| CM-26269 | Iron and Steel Institute of Thailand | 2 |
| CM-26276 | M.B.J. ENTERPRISE CO., LTD. | 3 |
| CM-26277 | ALPLA PACKAGING (THAILAND) CO.,LTD. | 3 |
| CM-26278 | SCG CEMENT COMPANY LIMITED | 1 |
| CM-26289 | Schaeffler Manufacturing (Thailand) Co.,Ltd | 2 |
| CM-26290 | Swarovski Manufacturing(Thailand)Co.,Ltd. | 1 |
| CM-26293 | Faculty of Science, Mahidol University | 1 |
| CM-26300 | TI AUTOMOTIVE (THAILAND) LTD. | 2 |
| CM-26302 | THE SIAM CEMENT (KAENG KHOI) COMPANY LIMITED (Branch 00001) | 4 |
| CM-26307 | FITESACNC COMPANY LIMITED | 2 |
| CM-26308 | Department of Materials Science, Faculty of Science, Kasetsart University | 2 |
| CM-26309 | Maejo University | 2 |
| CM-26310 | Prince of Songkla University | 6 |
| CM-26314 | King Mongkut's Institute of Technology Ladkrabang | 1 |
| CM-26317 | National Metal and Materials Technology Center | 1 |
| **104 customers** | | **256** |

## 6. Things in the prompt found wrong

1. **`createdBy`/`updatedBy` hold a user uid, not a display name** (`customerInstrumentService.ts:134,150,160`), so
   "Pulse import (Phase 90A)" did not fit. Stopped; owner ruled C (marker `pulse-import-phase-90a`).
2. Minor: the stored-field list says "+ photos"; `saveCustomerInstrument` does not write `photos` on create, so the
   imported documents have no `photos` field — the same as an instrument created in the app (matches R9).
3. Minor: "the 4 excluded Others UZ machines" — the CSV has 9 Others UZ rows; 4 are excluded only by that rule (3.1),
   the other 5 belong to group C accounts.
Everything else stated (field names, key functions, firebase-admin 14 imports, 515 rows, 256 / 104, class split
225/24/7) was confirmed.

Nothing else was changed: no update, no delete, no other collection, no Storage; src/, functions/, scripts/,
package.json, firestore.rules and tests untouched; the CSV and the decisions xlsx only read; nothing committed.
Scripts ran from the session scratchpad
`C:\Users\seela\AppData\Local\Temp\claude\s\340794311388\scratchpad` (cleared by Windows in time — the full text is below).

## 7. Full script text

### 7.1 dump_inputs.py (reads the CSV + xlsx to JSON, raw)
```python
# Phase 90A: dump the two owner inputs to JSON, raw (no trimming, no rules).
# Reads only. Rules R1-R10 are applied in plan_check.cjs.
import csv, json, sys, openpyxl

DOCS = 'C:/Users/seela/Desktop/LIMS-New/docs/'
OUT = sys.argv[1]

with open(DOCS + 'PHASE_90_PULSE_MACHINES.csv', encoding='utf-8-sig', newline='') as f:
    machines_csv = list(csv.DictReader(f))

wb = openpyxl.load_workbook(DOCS + 'PHASE_90A_DRAFT_DECISIONS.xlsx', data_only=True, read_only=True)

def sheet(name):
    it = wb[name].iter_rows(values_only=True)
    head = [str(h) for h in next(it)]
    return [{h: ('' if v is None else str(v)) for h, v in zip(head, r)} for r in it if any(v is not None for v in r)]

json.dump({
    'csv': machines_csv,
    'accounts': sheet('Accounts'),
    'machines': sheet('Machines'),
    'namemap': sheet('Name map'),
}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('csv', len(machines_csv))
```

### 7.2 plan_check.cjs (Task 1 — rules R1-R10, read-only checks, plan CSV)
```js
// Phase 90A — dry run. Applies owner rulings R1-R10 to the Pulse inputs, reads
// Firestore with .get() only, checks every planned row, writes the plan CSV.
// READ ONLY: no Firestore write call of any kind in this file.
// Usage: node plan_check.cjs <inputs.json> <outDir> [--csv]
'use strict';
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const projectRequire = createRequire('C:/Users/seela/Desktop/LIMS-New/package.json');
const { initializeApp, cert, getApps } = projectRequire('firebase-admin/app');
const { getFirestore } = projectRequire('firebase-admin/firestore');

const KEY_FILE = 'D:/key/scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json';
const PLAN_CSV = 'C:/Users/seela/Desktop/LIMS-New/docs/PHASE_90A_IMPORT_PLAN.csv';
const MARKER = 'pulse-import-phase-90a'; // owner ruling C (2026-12-07) for createdBy/updatedBy
const ZWICK = ['ZwickRoell GmbH & Co. KG', 'ZwickRoell Testing Systems GmbH', 'ZwickRoell Testing Systems Co. Ltd.', 'Zwick Roell Group'];

// Same as the app: serialKeyOf (customerEquipmentHistory.ts:138-140), dossierKeyOf (customerInstrumentList.ts:66).
const str = (v) => (typeof v === 'string' ? v : '');
const keyOf = (v) => (typeof v === 'string' ? v.trim().toUpperCase() : '');

// ---------- R1-R9: build the plan from the inputs (no Firestore) ----------
function buildPlan(inputs) {
  const accounts = {};
  for (const a of inputs.accounts) accounts[a['Pulse Technical Account']] = a;
  const machines = {};
  for (const m of inputs.machines) machines[m['Pulse Dossier']] = m;
  const names = {};
  for (const n of inputs.namemap) names[n['Pulse Product Group']] = n;

  const rows = [];
  const excluded = [];
  for (const c of inputs.csv) {
    const dossier = c['Dossier No'];
    const account = c['Technical Account'] === '' ? '(empty)' : c['Technical Account'];
    const m = machines[dossier];
    const a = accounts[account];
    const problems = [];
    if (!m) problems.push('no Machines-sheet row');
    if (!a) problems.push('no Accounts-sheet row');

    // R1 customer
    let customerCode = '';
    let accountExcluded = '';
    if (a) {
      const g = a['Group'].charAt(0);
      if (g === 'A') customerCode = a['LIMS customer no.'].trim();
      else if (g === 'B') {
        const d = a['Owner decision (blank: CM-xxxxx / Skip)'].trim();
        if (d === 'Skip') accountExcluded = 'account Skip';
        else if (/^CM-\d+$/.test(d)) customerCode = d;
        else problems.push(`group B decision not CM-xxxxx/Skip: "${d}"`);
      } else if (g === 'C') accountExcluded = 'account group C';
      else problems.push(`unknown group "${a['Group']}"`);
    }

    // R2 exclusions (all reasons recorded)
    const cls = m ? m['Class (1-4)'] : '';
    const reasons = [];
    if (c['Not In Use'] === 'Yes') reasons.push('Not In Use');
    if (m && m['Owner decision'].trim() === 'Skip') reasons.push('machine Skip');
    if (cls.startsWith('1')) reasons.push('class 1');
    if (c['Product Group'] === 'Others UZ') reasons.push('Others UZ');
    if (accountExcluded) reasons.push(accountExcluded);
    if (reasons.length) {
      excluded.push({ dossier, account, productGroup: c['Product Group'], cls, reasons });
      continue;
    }

    // R3 name
    const pg = c['Product Group'] === '' ? '(empty)' : c['Product Group'];
    const n = names[pg];
    let name = '';
    if (!n) problems.push(`Product Group "${pg}" not in Name map`);
    else name = n['Owner edit (blank = keep draft)'].trim() !== '' ? n['Owner edit (blank = keep draft)'] : n['DRAFT Machine/Equipment Name'];
    if (name.startsWith('??')) problems.push(`name not decided: "${name}"`);

    // R6 manufacturer
    const csvManu = c['Manufacturer'];
    const manufacturer = ZWICK.includes(csvManu.trim()) ? 'Zwick/Roell' : csvManu;

    // R7 serial (fallback to Dossier No)
    const serialFromDossier = c['Serial No'].trim() === '';
    const serial = serialFromDossier ? c['Dossier No'] : c['Serial No'];

    // Exactly what saveCustomerInstrument writes (customerInstrumentService.ts:135-161), values trimmed.
    const doc = {
      customerCode: customerCode.trim(),
      serialNumber: serial.trim(),
      serialKey: keyOf(serial),
      name: name.trim(),
      dossierNo: dossier.trim(),
      dossierKey: keyOf(dossier),
      assetTag: '', // R9
      manufacturer: manufacturer.trim(),
      model: '', // R5
      type: c['Machine Name'].trim(), // R4
      location: '', // R9
      softwareName: c['Software'].trim(), // R8
      softwareVersion: c['Software Version'].trim(),
    };
    rows.push({ doc, account, cls, productGroup: pg, serialFromDossier, problems });
  }
  return { rows, excluded };
}

// ---------- Firestore reads (.get only) ----------
function db() {
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(fs.readFileSync(KEY_FILE, 'utf8'))) });
  return getFirestore();
}

async function readFirestore() {
  const fs_ = db();
  const [cust, inst, jobs] = await Promise.all([
    fs_.collection('customers').get(),
    fs_.collection('customerInstruments').get(),
    fs_.collection('jobs').select('jobId', 'customerCode', 'isDeleted', 'status', 'equipment').get(),
  ]);
  const customers = {};
  cust.docs.forEach((d) => { customers[d.id] = str(d.data().name); });
  const instruments = inst.docs.map((d) => ({
    id: d.id,
    data: d.data(),
    createTime: d.createTime.toDate().toISOString() + '|' + d.createTime.nanoseconds,
    updateTime: d.updateTime.toDate().toISOString() + '|' + d.updateTime.nanoseconds,
  }));
  const jobItems = [];
  jobs.docs.forEach((d) => {
    const j = d.data();
    const eq = Array.isArray(j.equipment) ? j.equipment : [];
    eq.forEach((e) => jobItems.push({
      jobId: str(j.jobId), customerCode: str(j.customerCode), deleted: j.isDeleted === true,
      status: str(j.status), serialKey: keyOf(e && e.serialNumber),
    }));
  });
  return { customers, instruments, jobItems, counts: { customers: cust.size, instruments: inst.size, jobs: jobs.size, jobItems: jobItems.length } };
}

// ---------- checks ----------
function check(plan, live) {
  const storedSerial = {}; // customer \0 serialKey -> ids (app key: serialKey || serialKeyOf(serialNumber))
  const storedDossier = {}; // dossierKey -> ids
  for (const i of live.instruments) {
    const sk = str(i.data.serialKey) || keyOf(i.data.serialNumber);
    const k = str(i.data.customerCode) + '\u0000' + sk;
    (storedSerial[k] = storedSerial[k] || []).push(i.id);
    const dk = str(i.data.dossierKey) || keyOf(i.data.dossierNo);
    if (dk) (storedDossier[dk] = storedDossier[dk] || []).push(i.id);
  }
  const planSerial = {};
  const planDossier = {};
  for (const r of plan.rows) {
    (planSerial[r.doc.serialKey] = planSerial[r.doc.serialKey] || []).push(r);
    (planDossier[r.doc.dossierKey] = planDossier[r.doc.dossierKey] || []).push(r);
  }
  const jobsBySerial = {};
  for (const j of live.jobItems) if (j.serialKey && !j.deleted) (jobsBySerial[j.serialKey] = jobsBySerial[j.serialKey] || []).push(j);

  for (const r of plan.rows) {
    const p = r.problems;
    const d = r.doc;
    r.customerName = live.customers[d.customerCode];
    if (d.serialKey === '') p.push('serial empty');
    if (d.dossierKey === '') p.push('dossier empty');
    if (r.customerName === undefined) { p.push(`customer ${d.customerCode} not found`); r.customerName = ''; }
    const s = storedSerial[d.customerCode + '\u0000' + d.serialKey];
    if (s) p.push(`same serial stored for this customer: ${s.join(' ')}`);
    const dz = storedDossier[d.dossierKey];
    if (dz) p.push(`dossier already stored: ${dz.join(' ')}`);
    const ps = planSerial[d.serialKey];
    if (ps.length > 1) p.push(`serial twice in plan: ${ps.map((x) => x.doc.dossierNo + '@' + x.doc.customerCode).join(' ')}`);
    if (planDossier[d.dossierKey].length > 1) p.push('dossier twice in plan');
    // Merge check (prompt STOP: stored + job serial must be ONE entry): a job item with this
    // serial under another customer would make a second, separate entry.
    const js = jobsBySerial[d.serialKey] || [];
    r.jobs = js.map((j) => `${j.jobId}@${j.customerCode || '(none)'}`);
    const other = js.filter((j) => j.customerCode !== d.customerCode);
    if (other.length) p.push(`job item of this serial under other customer: ${other.map((j) => j.jobId + '@' + (j.customerCode || '(none)')).join(' ')}`);
    if (r.cls.startsWith('2') && js.length === 0) p.push('class 2 but no job item with this serial');
    r.check = p.length ? p.join('; ') : 'OK';
  }
}

// ---------- output ----------
const COLS = ['customerCode', 'customerName', 'name', 'dossierNo', 'serialNumber', 'assetTag', 'manufacturer', 'model', 'type', 'location', 'softwareName', 'softwareVersion', 'serialKey', 'dossierKey', 'createdBy/updatedBy', 'serialSource', 'pulseAccount', 'productGroup', 'class', 'jobItems', 'check'];
function csvCell(v) { return '"' + String(v).replace(/"/g, '""') + '"'; }
function planCsv(rows, extraCol) {
  const cols = extraCol ? COLS.concat([extraCol]) : COLS;
  const lines = [cols.map(csvCell).join(',')];
  for (const r of rows) {
    const vals = [r.doc.customerCode, r.customerName, r.doc.name, r.doc.dossierNo, r.doc.serialNumber, r.doc.assetTag, r.doc.manufacturer, r.doc.model, r.doc.type, r.doc.location, r.doc.softwareName, r.doc.softwareVersion, r.doc.serialKey, r.doc.dossierKey, MARKER, r.serialFromDossier ? 'Dossier No (Serial empty)' : 'Serial No', r.account, r.productGroup, r.cls, (r.jobs || []).join(' '), r.check];
    if (extraCol) vals.push(r[extraCol] || '');
    lines.push(vals.map(csvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function tally(rows, f) { const t = {}; rows.forEach((r) => { const k = f(r); t[k] = (t[k] || 0) + 1; }); return t; }

async function run(inputsPath) {
  const inputs = JSON.parse(fs.readFileSync(inputsPath, 'utf8'));
  const plan = buildPlan(inputs);
  const live = await readFirestore();
  check(plan, live);
  plan.rows.sort((a, b) => a.doc.customerCode.localeCompare(b.doc.customerCode) || a.doc.name.localeCompare(b.doc.name) || a.doc.serialKey.localeCompare(b.doc.serialKey));
  return { plan, live };
}

module.exports = { run, planCsv, tally, MARKER, PLAN_CSV, db };

if (require.main === module) {
  (async () => {
    const [inputsPath, outDir] = process.argv.slice(2);
    const { plan, live } = await run(inputsPath);
    const rows = plan.rows;
    console.log('Firestore read:', JSON.stringify(live.counts));
    console.log('rows:', rows.length);
    console.log('customers:', new Set(rows.map((r) => r.doc.customerCode)).size);
    console.log('per class digit:', JSON.stringify(tally(rows, (r) => r.cls.charAt(0))));
    console.log('per class label:', JSON.stringify(tally(rows, (r) => r.cls)));
    console.log('per Name:', JSON.stringify(tally(rows, (r) => r.doc.name)));
    console.log('per Manufacturer:', JSON.stringify(tally(rows, (r) => r.doc.manufacturer)));
    console.log('serial from Dossier No:', rows.filter((r) => r.serialFromDossier).length);
    console.log('check not OK:', rows.filter((r) => r.check !== 'OK').length);
    rows.filter((r) => r.check !== 'OK').forEach((r) => console.log('  ', r.doc.dossierNo, r.doc.customerCode, '|', r.check));
    console.log('excluded:', plan.excluded.length, JSON.stringify(tally(plan.excluded, (e) => e.reasons.join('+'))));
    const othersOnly = plan.excluded.filter((e) => e.reasons.length === 1 && e.reasons[0] === 'Others UZ');
    console.log('Others UZ excluded only by R2 Others UZ:', othersOnly.length);
    othersOnly.forEach((e) => console.log('  ', e.dossier, '|', e.account, '|', e.cls));
    console.log('Others UZ (all):', plan.excluded.filter((e) => e.reasons.includes('Others UZ')).map((e) => `${e.dossier} [${e.reasons.join('+')}]`).join('; '));
    fs.writeFileSync(path.join(outDir, 'plan.json'), JSON.stringify(plan, null, 1));
    fs.writeFileSync(path.join(outDir, 'existing_before.json'), JSON.stringify(live.instruments, null, 1));
    if (process.argv.includes('--csv')) { fs.writeFileSync(PLAN_CSV, planCsv(rows)); console.log('wrote', PLAN_CSV); }
  })().catch((e) => { console.error(e); process.exit(1); });
}
```

### 7.3 write_import.cjs (Task 2 — fresh re-check + one batch)
```js
// Phase 90A — Task 2: write the 256 planned instruments (owner typed OK, 2026-12-07).
// 1. Re-runs every Task 1 check fresh (plan_check.run) and compares the fresh plan with
//    the plan the owner reviewed (plan.json). Any difference or failure -> nothing written.
// 2. One batch of 256 batch.create() on auto ids in customerInstruments, in the shape
//    saveCustomerInstrument writes (customerInstrumentService.ts:135-161).
// 3. Adds the docId column to docs/PHASE_90A_IMPORT_PLAN.csv.
// Usage: node write_import.cjs <inputs.json> <reviewedPlan.json>
'use strict';
const fs = require('fs');
const { createRequire } = require('module');
const projectRequire = createRequire('C:/Users/seela/Desktop/LIMS-New/package.json');
const { FieldValue } = projectRequire('firebase-admin/firestore');
const { run, planCsv, MARKER, PLAN_CSV, db } = require('./plan_check.cjs');

const EXPECTED = 256;
const FIELDS = ['customerCode', 'serialNumber', 'serialKey', 'name', 'dossierNo', 'dossierKey', 'assetTag', 'manufacturer', 'model', 'type', 'location', 'softwareName', 'softwareVersion'];

function stop(msg) { console.error('STOP — nothing written: ' + msg); process.exit(2); }

(async () => {
  const [inputsPath, reviewedPath] = process.argv.slice(2);
  const reviewed = JSON.parse(fs.readFileSync(reviewedPath, 'utf8')).rows;
  const { plan, live } = await run(inputsPath);
  const rows = plan.rows;
  console.log('fresh read:', JSON.stringify(live.counts));

  if (rows.length !== EXPECTED) stop(`fresh plan has ${rows.length} rows`);
  const bad = rows.filter((r) => r.check !== 'OK');
  if (bad.length) stop(`${bad.length} rows fail: ` + bad.map((r) => r.doc.dossierNo + ' ' + r.check).join('; '));
  if (live.counts.instruments !== 7) stop(`customerInstruments has ${live.counts.instruments} documents, expected 7`);
  const reviewedBy = {};
  reviewed.forEach((r) => { reviewedBy[r.doc.dossierKey] = r.doc; });
  if (reviewed.length !== rows.length) stop('reviewed plan size differs');
  for (const r of rows) {
    const old = reviewedBy[r.doc.dossierKey];
    if (!old) stop(`row ${r.doc.dossierNo} not in reviewed plan`);
    for (const f of FIELDS) if (old[f] !== r.doc[f]) stop(`row ${r.doc.dossierNo} field ${f} differs from reviewed plan`);
  }
  console.log('fresh checks: 256 rows, all OK, identical to the reviewed plan');

  const firestore = db();
  const col = firestore.collection('customerInstruments');
  const batch = firestore.batch();
  for (const r of rows) {
    const ref = col.doc(); // auto id, as addDoc
    r.docId = ref.id;
    const data = {};
    for (const f of FIELDS) data[f] = r.doc[f];
    data.updatedAt = FieldValue.serverTimestamp();
    data.updatedBy = MARKER;
    data.createdAt = FieldValue.serverTimestamp();
    data.createdBy = MARKER;
    batch.create(ref, data);
  }
  const results = await batch.commit();
  console.log('batch committed:', results.length, 'writes, commit time', results[0] && results[0].writeTime.toDate().toISOString());

  fs.writeFileSync(PLAN_CSV, planCsv(rows, 'docId'));
  fs.writeFileSync(reviewedPath.replace(/\.json$/, '_written.json'), JSON.stringify(plan, null, 1));
  console.log('docId column written to', PLAN_CSV);
})().catch((e) => { console.error('ERROR', e); process.exit(1); });
```

### 7.4 readback.cjs (Task 2 step 4 — read-back, .get only)
```js
// Phase 90A — Task 2 step 4: read back (.get only). Count, compare every written field
// with the plan, and confirm the 7 pre-existing documents are unchanged.
// Usage: node readback.cjs <plan_written.json> <existing_before_baseline.json>
'use strict';
const fs = require('fs');
const { MARKER, db } = require('./plan_check.cjs');
const FIELDS = ['customerCode', 'serialNumber', 'serialKey', 'name', 'dossierNo', 'dossierKey', 'assetTag', 'manufacturer', 'model', 'type', 'location', 'softwareName', 'softwareVersion'];
const SHAPE = FIELDS.concat(['createdAt', 'createdBy', 'updatedAt', 'updatedBy']).sort().join(',');

(async () => {
  const [planPath, beforePath] = process.argv.slice(2);
  const rows = JSON.parse(fs.readFileSync(planPath, 'utf8')).rows;
  const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
  const snap = await db().collection('customerInstruments').get();
  console.log('customerInstruments count:', snap.size, snap.size === 7 + 256 ? '(= 7 + 256)' : '(UNEXPECTED)');
  const byId = {};
  snap.docs.forEach((d) => { byId[d.id] = d; });

  let fieldErrors = 0;
  let checked = 0;
  for (const r of rows) {
    const d = byId[r.docId];
    if (!d) { fieldErrors++; console.log('MISSING', r.docId, r.doc.dossierNo); continue; }
    const data = d.data();
    const errs = [];
    if (Object.keys(data).sort().join(',') !== SHAPE) errs.push('field set ' + Object.keys(data).sort().join(','));
    for (const f of FIELDS) if (data[f] !== r.doc[f]) errs.push(`${f}=${JSON.stringify(data[f])} plan ${JSON.stringify(r.doc[f])}`);
    if (data.createdBy !== MARKER || data.updatedBy !== MARKER) errs.push('createdBy/updatedBy');
    for (const t of ['createdAt', 'updatedAt']) if (!data[t] || typeof data[t].toDate !== 'function') errs.push(t + ' not a Timestamp');
    if (errs.length) { fieldErrors++; console.log('DIFF', r.docId, r.doc.dossierNo, errs.join('; ')); }
    checked++;
  }
  console.log(`new documents compared: ${checked}, with differences: ${fieldErrors}`);
  const sample = byId[rows[0].docId].data();
  console.log('sample createdAt:', sample.createdAt.toDate().toISOString(), 'kind:', sample.createdAt.constructor.name);

  let unchanged = 0;
  for (const b of before) {
    const d = byId[b.id];
    if (!d) { console.log('OLD MISSING', b.id); continue; }
    const sameData = JSON.stringify(d.data()) === JSON.stringify(b.data);
    const ut = d.updateTime.toDate().toISOString() + '|' + d.updateTime.nanoseconds;
    const sameUpdate = ut === b.updateTime;
    console.log(`old ${b.id} ${b.data.customerCode} serial ${b.data.serialNumber}: data ${sameData ? 'identical' : 'DIFFERENT'}, updateTime ${sameUpdate ? 'unchanged' : 'CHANGED'} (${ut})`);
    if (sameData && sameUpdate) unchanged++;
  }
  console.log(`pre-existing unchanged: ${unchanged} of ${before.length}`);
  const others = snap.docs.filter((d) => !before.some((b) => b.id === d.id) && !rows.some((r) => r.docId === d.id));
  console.log('documents neither old nor written:', others.length);
})().catch((e) => { console.error(e); process.exit(1); });
```
