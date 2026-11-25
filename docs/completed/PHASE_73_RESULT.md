# Phase 73 — RESULT: Express customer match report (READ ONLY)

Date: 2026-11-05. Nothing was written to Firestore. No file under src/, scripts/, package.json or
firestore.rules was touched. No dependency was added and no test was changed. Nothing was committed.

New files in the repo:
- `docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx`: one sheet, 325 rows, sorted by group then code.
- This file.

All scripts and raw data are in the session scratchpad, outside the repo.

The run first STOPPED on a wrong fact (see "Facts in the prompt found wrong" below). The owner then
gave rulings R-A, R-B and R-C ("Yes, use recommended"), and the work went on from Task 1.

## Pre-work
- `git branch`: `feature/trace-ui` (as expected).
- `git worktree list`: one worktree, `C:/Users/seela/Desktop/LIMS-New`, at `4cf4cb4 [feature/trace-ui]`.
- `git status --short`:
  - 5 modified files, all from Phase 71/72: CustomerModal.tsx, CustomerCardView.tsx,
    CustomerDetailPage.tsx, customerService.ts, types/index.ts.
  - 10 untracked files: Phase 71/72/73 docs, the phase71/72 tests, a validation report, and the
    serial-bracket backup JSON.
- Dev server:
  - `node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js` (PID 27664).
  - Its parent is `npm run dev` (PID 15272).
  - The other node processes are the PDF MCP server.
  - Nothing runs from `LIMS-New-Backup`.
- Key file `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`: exists.
- Tools:
  - Python 3.13.14 with openpyxl 3.1.5, used for both reading and writing the spreadsheet.
  - firebase-admin from the project's node_modules, used for the read.

## Task 1 — LIMS customers (read only)
The read script (`read_customers.cjs`, in the scratchpad) makes one Firestore call:
`getFirestore().collection('customers').get()`.

Before running it, I searched the script for write calls with the regex
`\.(set|update|add|delete|create|batch|runTransaction|bulkWriter|recursiveDelete)\(`.
Result: **no match**. The output is saved as `lims_customers.json` in the scratchpad.

**50 customers**, with document ids CM-25001 … CM-26047.

| Meaning | Actual field | Docs that have it |
|---|---|---|
| Customer number | **the document id** (e.g. `CM-26047`) | 50 |
| Customer number (field) | `customerCode` | **1** (CM-25010 only) |
| Name | `name` | 50 |
| Address | `address` | 50 (all non-empty) |
| Contact person | `contact` | 39 |
| Contact person (legacy) | `contactName` / `contactPhone` / `contactEmail` | 2 (CM-25009, CM-25010) |
| Contact phone | `phone` | 39 |
| Office phone | `officePhone` | 1 (CM-26047) |
| Tax ID | `taxId` | 2 |

Other fields found: `email` (39), `customerId` (3), `portalCode` (6).

Because every LIMS customer already has an address, R2 means no English address is needed for
groups 1–2.

## Rulings applied
- R1–R6 and the field mapping are as in the prompt.
- **R-A:** Group 4 = the union of rows that share a Tax ID and branch, plus exact-name pairs.
- **R-B:** ปูนซิเมนต์ไทย (แก่งคอย) ป-0003/ป-0009 go to Group 4, with a note that their branches differ.
- **R-C:** a blank branch with the same Tax ID as a สำนักงานใหญ่ row counts as the same branch, so
  those rows go to Group 4 with a note. This adds ภ-0001, ส-0004, ส-0022, ค-0014, ฝ-0001 and ฝ-0002,
  so Group 4 = 49 rows.

## Counts per group
| Group | Rows |
|---|---|
| 1 Exact match | **0** |
| 2 Near match — confirm | **39** |
| 3 New | **237** |
| 4 Duplicate in Express — choose | **49** |
| **Total** | **325** |

- **Group 1 is empty.** No Express name is identical to a LIMS name after R1 normalisation. Every
  match differs at least in case or legal suffix (e.g. "Co.,Ltd" vs "COMPANY LIMITED"), so all of
  them are in group 2.
- **Group 2 reasons** are listed per candidate in the Note column. They include:
  - equal after ignoring case, punctuation and legal suffix;
  - the English registry name matches;
  - same Tax ID;
  - a hand-checked match, with the reason written out (e.g. LIMS "Union Pionner" typo; registry
    "WHITE CLOUND").
- When unsure between group 2 and group 3, I chose group 2, as the prompt says.
- **Group 4 rows** still show any LIMS candidate.

## English not found
- **Names:** 16 rows have a Thai name and no English name with a source.
  - 186 rows have Thai names; all of them are in groups 2–4.
  - In those 16 rows, the Express name is kept and the Note says why:
    - ค-0006, ก-0003, ค-0009: research-project names, with no organisation to look up.
    - ส-0019 "สหกรณ์ จ.ตรัง": no full name, no Tax ID.
    - ค-0007: no Tax ID.
    - A-0009, ค-0001, ท-0012: the registry lookup by Tax ID failed. No other source was searched.
    - ว-0005 วิริยะประกันภัย: **sources disagree.** The Express name has no (มหาชน) and no Tax ID.
    - ก-0006, ศ-0002, ศ-0003, ส-0014, ส-0021: only an unofficial or partial English name was found.
    - ฝ-0001, ฝ-0002: only the parent body's name was found (Rubber Authority of Thailand).
- **Addresses:** 103 of the group-3 rows with a Thai address have no English address. The Express
  address is kept and marked "English address not found".
  - 29 group-3 rows have an English address, each with its source URL.
  - **91 of the 103 were not searched.** They are mostly small companies; the Note says
    "(not searched)".
  - The other 12 were searched, and the result was not found or sources disagree. The reason is in
    the Note.
- Every English name and address in the report has a URL in the Source URL column. This was checked
  by script: there are 0 English values without a URL, and 0 Thai characters in either English
  column.

### Sources used
- **DBD DataWarehouse (by Tax ID): blocked.**
  - The openapi returned 429 from Incapsula bot protection; the datawarehouse page looped on
    redirects.
  - I did not try to get around the bot protection.
  - I used two mirrors of the DBD registry data instead, both keyed by Tax ID:
    - **data.creden.co** (the main source; 5 lookups failed)
    - **dataforthai.com** (it rate-limited after about 55 requests)
  - The English names in the report are the registry's English names. The Note shows the registry
    Thai name and status when they differ from Express.
- Government and university names and addresses come from their own sites, found by web search.
- A few company addresses come from the company's own site or from listings: JobThai, Panjiva,
  foursource, the TEI green label, dibt.de. For a listing source, the Note says what kind it is.

## LIMS customers matched by more than one Express row
| LIMS | Express rows |
|---|---|
| CM-25002 | A-0001, J-0002 |
| CM-25004 | I-0004, S-0016 |
| CM-25005 | ก-0002, ก-0007 (different addresses — noted) |
| CM-25009 | ม-0012, ส-0004 |
| CM-26011 | จ-0003, ศ-0005, ส-0010 |
| CM-26012 | C-0003, ค-0007 |
| CM-26019 | E-0004, S-0004 |
| CM-26024 | ค-0004, ค-0006, ศ-0001 |

Possible duplicates inside LIMS itself (noted in the report; not changed):
- Pandora: CM-26026, CM-26036 and CM-26038.
- PTTGC Branch 13 (GC13): CM-25006 and CM-26030.

LIMS customers that no Express row matches: CM-25007, CM-25010, CM-25011, CM-26025, CM-26027,
CM-26044, CM-26047.

## Facts in the prompt found wrong
1. **"20 groups (41 rows) share Tax ID AND branch but have different names"** is wrong.
   - Only **18 groups / 37 rows** have different names.
   - The other 2 groups have the same names: Schaeffler S-0001/S-0015 and เทซ่า ท-0017/ท-0019.
   - So "41 rows + the 3 name pairs" double-counts; the union is 43 rows.
   - This stopped the run until the owner ruled (R-A/R-B/R-C).
2. **`PHASE_71_RESULT.md:77`** is the wrong line. The `setDoc customers/*` row is line 76; line 77
   is the "catch" row.
3. **The Customer interface** is at `src/types/index.ts:137-161`, not ~137-160.
4. **The customer number is not a stored field.** It is the Firestore document id. `customerCode`
   exists on only 1 of 50 documents. Two legacy documents use `contactName`/`contactPhone` instead
   of `contact`/`phone`.
5. **Not a prompt fact, but found in the data:** two Express Tax IDs start with `0094`, which looks
   mistyped:
   - ม-0004 มหาวิทยาลัยเทคโนโลยีสุรนารี: `0094000288654`
   - ส-0009 สถาบันเทคโนโลยีปทุมวัน: `0094000158521`

   The registry has no record for either. Both are flagged in the Note and left as written.

## For Phase 73A (not done here)
- The owner fills the "Owner decision" column for groups 2 and 4.
- **Registry name differs from the Express name.** For some rows, the registry name found for the
  Express Tax ID differs from the Express name (e.g. ซ-0006 → FITESACNC, ย-0004 → KNAUF R&D CENTER,
  ย-0001 → UNIQUE PLASTIC INDUSTRY). The Note shows the registry Thai name, and the owner should
  confirm the name before import.
- **"Fields to fill" for group 3** shows the whole new record:
  - The English name/address is used where one was found; otherwise the Express value.
  - Contact and office phone are copied exactly as written in Express. Some contain fax numbers or
    "โทร" text.
