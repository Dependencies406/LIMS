# Phase 73A — Import Express customers into LIMS (production write)

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase writes to the production Firestore. Nothing in the app shows an error if it goes wrong. A wrong
merge leaves a duplicate customer, and a wrong number collides with a later Job. The hard part is the gate:
build the full plan, prove its counts, and only then write. STOP (do not work around) if the key file is
missing, a gate count differs from this prompt, a customer number is already taken, or any stated fact is
wrong.

## Context for a fresh session
- Phase 73 (read-only match report): `docs/completed/PHASE_73_RESULT.md`. Its findings:
  - The customer number is the document id in `customers` (e.g. `CM-26047`). It is not a stored field.
  - There were 50 LIMS customers on 2026-11-05.
  - Two legacy docs (CM-25009, CM-25010) use `contactName`/`contactPhone`.
- Inputs, both already in docs/:
  - `docs/PHASE_73_CUSTOMER_MATCH_REPORT.xlsx`: sheet `Match report`, 325 data rows, header row 1.
    Columns:

    | Col | Header |
    |---|---|
    | A | Express code |
    | B | Express name |
    | C | Group |
    | D | LIMS customer no. |
    | E | LIMS name |
    | F | English name found |
    | G | English address found |
    | H | Source URL |
    | I | Fields to fill |
    | J | Note |
    | K | Owner decision |
    | L | Decision basis |

  - `docs/PHASE_73_EXPRESS_CUSTOMERS.xlsx`: sheet `ลูกค้า`, header row 4, data rows 5–329. Columns:

    | Col | Header |
    |---|---|
    | A | รหัสลูกค้า |
    | B | ชื่อลูกค้า |
    | C | ที่อยู่ |
    | D | ผู้ติดต่อ |
    | H | โทร. |
    | J | Tax ID |

    Text contains U+00A0.
- Verified by the planner on 2026-11-06 (read `C:\Users\seela\Desktop\LIMS-New\src` and the two files above):
  - **Owner decision (col K):** all 325 rows are filled. Each value is one of:
    - `CM-xxxxx`: 38 rows, every target different.
    - `New`: 264 rows.
    - `New: <name>`: 4 rows (ก-0002, T-0008, ป-0003, ป-0009).
    - `Skip`: 19 rows.

    So 268 rows are new customers and 38 rows fill an existing one: 268 + 38 + 19 = 325.
  - **Fields to fill (col I):**
    - For new rows it holds the full record, as lines `name → …`, `address → …`, `contact → …`,
      `officePhone → …`, `taxId → …`. In group 4 those lines follow an `If kept as new:` line.
    - It holds no full record for P-0001, ก-0002 and ค-0006.
    - For `CM-xxxxx` rows it holds a line `If CM-xxxxx: officePhone → …; taxId → …`.
  - **`customerService.createCustomer`** (`src/services/customerService.ts:121`):
    - It refuses an existing doc id (lines ~123-126).
    - It writes exactly these fields: `name`, `contact`, `address`, `email` (`''`), `phone` (`''`),
      `officePhone`, `taxId`, `createdAt`/`updatedAt` = serverTimestamp (lines ~129-141).
  - **Counter:** `system/customerIdSettings` (`src/services/customerIdService.ts:4`).
    - The number is `${prefix}-${YY}${currentSequence padded to 3}` (`formatCustomerId`, :151-156).
    - `currentSequence` is the NEXT number to use.
    - The app increments it after each save (:135-144).
  - **`Customer` interface:** `src/types/index.ts:137`.
- Owner's rulings:
  - **Phase 73 rulings R1–R6:** see `docs/completed/PHASE_73_PROMPT_CUSTOMER_MATCH_REPORT.md`. R2: existing
    customers get ONLY empty fields filled; a value already there is never changed.
  - **2026-11-06, decisions in col K:** accepted as filled. That includes:
    - The two mistyped Tax IDs are imported with Tax ID BLANK: ม-0004 `0094000288654` and ส-0009
      `0094000158521`.
    - `New: <name>` means: use that exact name.
  - **2026-11-06, ruling A on Express ผู้ติดต่อ:** in practice that column holds fax or department phone
    numbers, not people. So:
    - Contact person is never written by this import, for new and existing customers alike.
    - The ผู้ติดต่อ text is appended to Office Phone: `<โทร.> <ผู้ติดต่อ>`, or `<ผู้ติดต่อ>` alone when
      โทร. is empty.
    - Exception: the 2 rows holding an e-mail address (ส-0016 `sudawan.k@spm-plate.com`, ส-0018
      `อีเมล: webmaster@ocsb.go.th.`) put the address into `email` instead: `sudawan.k@spm-plate.com` and
      `webmaster@ocsb.go.th`.
  - Phase 71 ruling: if an offered customer number is already taken, show the error and STOP (no skipping
    to the next free number).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_73A_PROMPT_CUSTOMER_IMPORT.md — this file
  - docs/completed/PHASE_73_RESULT.md — field names and how the report was built
  - src/services/customerService.ts:121-147 and src/services/customerIdService.ts:1-160 — read only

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
Key file: D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json (missing → STOP, ask).
All scripts live in the session scratchpad, NOT the repo. Use firebase-admin
from the project's node_modules and Python openpyxl, as Phase 73 did.

## Task 1 — Gate: build the plan (NO writes)
1. Read both xlsx files. Normalise every text value you will write:
   U+00A0 → space, collapse repeated spaces, trim.
2. For each report row, by col K:
   - `Skip`: nothing.
   - `CM-xxxxx`: an UPDATE of that doc with the two candidate values:
       officePhone = Express โทร. with ผู้ติดต่อ appended (ruling A)
       taxId       = Express Tax ID, digits only
   - `New` / `New: <name>`: a CREATE with
       name        = the `<name>` after "New: " if given; else the `name →` line
                     of col I; for P-0001 and ค-0006 (no record in col I) the
                     Express name
       address     = the `address →` line of col I; for P-0001, ก-0002, ค-0006
                     the English address in col G if present, else the Express
                     address
       contact     = ''   (ruling A)
       officePhone = Express โทร. with ผู้ติดต่อ appended (ruling A)
       email       = '' except ส-0016 and ส-0018 (values in Context)
       phone       = ''
       taxId       = Express Tax ID, digits only; BLANK for ม-0004 and ส-0009
   - Anything else in col K → STOP and list the rows.
   - ส-0016 and ส-0018 take the email exception; their ผู้ติดต่อ is not appended
     to Office Phone.
3. Read every doc in `customers` and `system/customerIdSettings` with `.get()`
   only. Show the script has no set/update/add/delete/batch/transaction call.
4. Checks. Any failure → STOP and report it; do not write:
   a. Counts: 268 CREATE, 38 UPDATE, 19 Skip, total 325.
   b. Every `CM-xxxxx` target exists in `customers`.
   c. For each UPDATE, list the fields that are actually empty in LIMS.
      Empty means missing, null, or whitespace only. Only those fields will be
      written. `contact` is never written. Show the count of UPDATE docs that
      have at least one field to write.
   d. No two CREATE names are equal, and no CREATE name equals an existing
      LIMS name. Compare case-insensitive after normalising.
   e. Every non-blank taxId is exactly 13 digits.
   f. Settings: prefix is `CM`, currentYear is 2026, and you report
      currentSequence. The 268 numbers from currentSequence upward, in report
      row order, are listed, and NONE exists in `customers` (Phase 71 ruling).
   g. Exactly 2 rows use the email exception, and no `contact` value is in the
      plan.
5. Save the full plan as JSON in the scratchpad. Report the counts and five
   sample CREATE records: P-0001, ก-0002, ส-0018, ม-0004, B-0002.
Nothing else starts until every check passes.

## Task 2 — Backup, then write
1. Save a JSON backup of the current data of every UPDATE target doc in the
   scratchpad. Report its full path.
2. CREATE, in report row order, one Firestore transaction per customer:
     read system/customerIdSettings; id = CM-26<currentSequence padded to 3>;
     read customers/<id>: if it exists → abort the run and STOP;
     create customers/<id> with the plan fields + createdAt/updatedAt =
       serverTimestamp (same field set as createCustomer);
     update system/customerIdSettings currentSequence + 1.
   If a transaction fails, STOP. Report what was already created; do not
   retry or clean up on your own.
3. UPDATE: for each target, write only the fields found empty in Task 1 4c,
   plus updatedAt = serverTimestamp. Re-check emptiness inside the transaction.
   If a field is no longer empty, skip that field and list it.

## Task 3 — Verify by reading back (.get() only)
  - customers count = before + 268.
  - Each created doc equals its plan record.
  - Each updated doc differs from its backup only in the planned fields and
    updatedAt.
  - Settings currentSequence = before + 268.

## Task 4 — Report
Write docs/PHASE_73A_RESULT.md containing:
  - the pre-work output;
  - the Task 1 counts and check results;
  - the backup path;
  - the numbers created (first and last);
  - a table: Express code → LIMS number → name, for all 268 CREATE rows;
  - a list of the UPDATE docs with the fields written;
  - any field skipped in Task 2.3;
  - the Task 3 results;
  - any fact in this prompt found wrong.

## Constraints
  - Writes allowed ONLY to: new docs in `customers`, the empty fields (plus
    updatedAt) of the 38 target docs, and `system/customerIdSettings`
    currentSequence. Nothing else in Firestore.
  - No change to any file under src/, scripts/, package.json or
    firestore.rules. New repo files: docs/PHASE_73A_RESULT.md only.
  - Do NOT delete any customer or field. Do NOT change any non-empty value.
  - Do NOT translate, transliterate or "clean up" names, addresses or phone
    text beyond the normalisation in Task 1.1.
  - Do NOT add dependencies. Do NOT modify tests.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_73A_RESULT.md` shows:
  - all Task 1 checks passed: 268 / 38 / 19;
  - a backup path;
  - Task 3 read-back matching.
- In the app:
  - The Customers page has 268 more customers.
  - Settings "Next" has moved up by 268.
  - Spot checks match the report:
    - B-0002: Office Phone ends with `Fax:02-664-9266`, Contact blank.
    - ม-0004: Tax ID blank.
    - ส-0018: Email `webmaster@ocsb.go.th`.
    - CM-25002: Office Phone and Tax ID filled, name unchanged.
