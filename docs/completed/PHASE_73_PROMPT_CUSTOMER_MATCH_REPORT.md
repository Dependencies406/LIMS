# Phase 73 — Express customer list: match report (READ ONLY)

## Model and effort
**Claude Opus 5.5 · Effort: High**
No app code changes. The hard part is judgement: deciding whether an Express customer is
already in LIMS when names differ (Thai vs English, "Co.,Ltd" vs "Company Limited"), and
finding the real English name/address on the internet without inventing one. A wrong
"new customer" verdict becomes a duplicate customer in production in Phase 73A, and nothing
shows an error. STOP (do not work around) if: the key file is missing, the web tools are
not available, or any step would write to Firestore.

## Context for a fresh session
- Previous customer phases: docs/completed/PHASE_71_RESULT.md (customer-number counter),
  docs/completed/PHASE_72_RESULT.md (Office Phone + Tax ID).
- Verified by the planner on 2026-11-05:
  - Input file: `docs/PHASE_73_EXPRESS_CUSTOMERS.xlsx`, export from the Express accounting
    program. Use sheet `ลูกค้า` only (ignore `Sheet1`, the raw report). Header row 4, data
    rows 5–329 = 325 customers. Columns: รหัสลูกค้า, ชื่อลูกค้า, ที่อยู่, ผู้ติดต่อ,
    เลขที่บ/ช, เครดิต (วัน), วงเงิน (บาท), โทร., เงื่อนไขชำระ, Tax ID, สาขา, ส่วนลด, ประเภทลูกค้า.
  - Names contain non-breaking spaces (U+00A0), e.g. `ADIENT\u00a0&\u00a0SUMMIT...`.
  - 186 names and 182 addresses are Thai. 305 rows have a Tax ID, all 13 digits.
  - Within Express: 3 names appear twice (Schaeffler S-0001/S-0015, เทซ่า เทป ท-0017/ท-0019,
    ปูนซิเมนต์ไทย (แก่งคอย)); 20 groups (41 rows) share Tax ID AND branch but have different
    names (e.g. A-0008 AGC VINYTHAI / อ-0014 เอจีซี วีนิไทย; H-0001 Honda Lock / M-0010
    Minebea AccessSolutions). 7 Tax IDs are shared only across different branches.
  - Customers are stored in Firestore collection `customers`
    (docs/completed/PHASE_71_RESULT.md:77). `Customer` interface: `src/types/index.ts`
    ~137-160; after Phase 72 it has `phone` (contact person's phone), `officePhone`, `taxId`
    (PHASE_72_RESULT.md, files table). The field names for customer name, address and
    contact person are UNVERIFIED — read the interface and report them.
  - Read-only Firestore pattern used before: a script kept in the scratchpad (not the repo),
    `.get()` calls only, key file `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`
    (docs/completed/PHASE_69A_RESULT.md:9).
- Owner's rulings (2026-11-05):
  - R1 Match by customer NAME. Exact = identical after only: U+00A0 → space, collapse
    repeated spaces, trim. Any other difference (case, punctuation, legal suffix, Thai vs
    English) is NOT exact → goes to the report for the owner to confirm.
  - R2 Existing customers: fill only fields that are EMPTY in LIMS. Never change a value
    that is already there (including Thai names already in LIMS).
  - R3 Data written into LIMS is in English. English name/address must come from an
    internet source, with the URL. If not found: keep the Express value and mark
    "English not found". Never translate or transliterate yourself.
  - R4 Duplicates inside Express: do not decide — list them for the owner to choose.
  - R5 Same Tax ID across DIFFERENT branches = separate customers.
  - R6 New customers get numbers from the LIMS counter — in Phase 73A, not here.
  - Field mapping: ชื่อลูกค้า → name, ที่อยู่ → address, ผู้ติดต่อ → contact person (as
    written, no lookup), โทร. → `officePhone` (text as written), Tax ID → `taxId` (13 digits).
    Not imported: เลขที่บ/ช, เครดิต, วงเงิน, เงื่อนไขชำระ, สาขา, ส่วนลด, ประเภทลูกค้า.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md — this file
  - src/types/index.ts — the Customer interface only (field names)
  - docs/PHASE_73_EXPRESS_CUSTOMERS.xlsx — sheet ลูกค้า

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Never move work to GitHub/cloud.
Do not commit; do not ask the owner to commit.

## Task 1 — Gate: read LIMS customers (read only)
Write a scratchpad script (outside the repo) that reads every document in `customers`
with `.get()` only. Before running it, show that the script contains no set/update/add/
delete/batch/transaction call. Save the result as JSON in the scratchpad. Report: number
of customers, and the actual field names for name, address, contact person, phone,
officePhone, taxId, customer number. If the key file is missing, STOP and ask the owner.
Nothing else starts until this passes.

## Task 2 — Group every Express row (325 rows)
Group 4 — "Duplicate in Express — choose": rows whose names are exact-equal (R1) to
  another Express row, and rows sharing Tax ID AND branch with another row (20 groups,
  41 rows + the 3 name pairs). Still show any LIMS match for them.
Group 1 — "Exact match": exact-equal (R1) to one LIMS customer name.
Group 2 — "Near match — confirm": a likely LIMS match that is not exact. Likely means any
  of: equal after ignoring case, punctuation and legal suffixes (Co.,Ltd / Co., Ltd. /
  Company Limited / Ltd / Public Company Limited / PCL / บริษัท / จำกัด / (มหาชน));
  the English name found in Task 3 matches that way; same Tax ID as a LIMS customer.
  List every candidate. When unsure between 2 and 3, choose 2.
Group 3 — "New": no likely LIMS match.
Flag any LIMS customer that more than one Express row points to.

## Task 3 — English name and address from the internet
Look up only where needed: Thai names in groups 2, 3, 4; Thai addresses where the
address will be written (group 3, or LIMS address empty in groups 1–2).
  - Source order: DBD DataWarehouse by Tax ID (official English company name); the
    company's own website; other reputable listings. Record the URL used.
  - The English address must be the SAME location as the Express address (same house
    number / estate / branch). A head-office address for a branch row does not count.
  - At most 3 searches per row. Not found or sources disagree → keep the Express value,
    note "English not found" or "sources disagree".
  - Never translate or transliterate yourself (R3). Contact person names: no lookup.

## Task 4 — Report file
Write docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx, one plain sheet, one row per Express row,
sorted by group then Express code. Columns:
  Express code | Express name | Group | LIMS customer no. | LIMS name |
  English name found | English address found | Source URL | Fields to fill (empty in
  LIMS → value; for group 3 the full new record) | Note | Owner decision (blank)
Use a spreadsheet library already in package.json or Python openpyxl in the scratchpad.
Do NOT add a dependency. If neither exists, write UTF-8-with-BOM CSV instead and say so.

## Task 5 — Report
Write docs/PHASE_73_RESULT.md: pre-work output; Task 1 output (count, field names,
proof of no write calls); count per group (must total 325); number of rows "English not
found"; LIMS customers matched by more than one Express row; any fact in this prompt
found wrong.

## Constraints
  - READ ONLY. No write of any kind to Firestore. No change to any file under src/,
    scripts/, package.json or firestore.rules.
  - New files allowed: docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx (or .csv),
    docs/PHASE_73_RESULT.md, and scratchpad files outside the repo.
  - Do NOT add dependencies. Do NOT modify tests.
  - Do NOT translate names or addresses yourself; do NOT guess an English address.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner opens docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx and sees all 325 Express
customers, each in one of the 4 groups; every English name/address has a source link;
group counts in PHASE_73_RESULT.md add up to 325; the RESULT shows the read script had
no write calls. He then fills the "Owner decision" column for groups 2 and 4.
