# Phase 90 — Pulse machines: match report against LIMS customers and register (READ ONLY)

## Model and effort
**Claude Sonnet 5.5 · Effort: High**
No app code changes. The work is mechanical once the rules below are applied: group Pulse accounts against LIMS
customers, then check every Pulse machine against what LIMS already holds (stored register + old jobs). Anything
uncertain goes to the owner in the report; Claude Code never decides it. STOP (do not work around) if: the key file is
missing, the CSV does not match the gate, or any step would write to Firestore.

## Context for a fresh session
- Source: ZwickRoell "Pulse" (Dynamics 365). The planner read the Active Machines list (549 rows) in the owner's Chrome on
  2026-12-07 and saved the filtered list as `docs/PHASE_90_PULSE_MACHINES.csv` (UTF-8 with BOM, header + 515 rows,
  232 distinct Technical Account values, 73 rows with empty Serial No.). Columns: Dossier No, Machine Name, Serial No,
  Machine Type, Product Group, Manufacturer, Software, Software Version, Technology, Technical Account,
  Commercial Account, Not In Use. Already cut by the owner: 14 "Mould" rows and 20 non-machine rows (accessories etc.).
- LIMS register as designed in Phase 68 (docs/completed/PHASE_68_PROMPT_CUSTOMER_INSTRUMENT_REGISTER.md:59-63; field names
  UNVERIFIED — confirm in `src/services/customerInstrumentService.ts` `toInstrument` (was :56) and
  `src/services/customerInstrumentList.ts`): top-level collection `customerInstruments`; fields `customerCode, serialNumber,
  serialKey, name, dossierNo, dossierKey, assetTag, manufacturer, model, type, location, softwareName, softwareVersion`.
  `serialKey` = `str(x).trim().toUpperCase()` (`serialKeyOf`, customerEquipmentHistory.ts:137-141 in Phase 68 RESULT);
  `dossierKey` = `trim().toUpperCase()`. Required fields in the app: Machine/Equipment Name, Dossier No., Serial No.,
  Manufacturer, Model, Location (`REQUIRED_INSTRUMENT_FIELDS`). Line numbers date from 2026-11-04 and may have moved.
- Instruments also exist only in old jobs: the customer page lists "stored instruments ∪ instruments found in job rows"
  (`buildEquipmentRows`, customerEquipmentHistory.ts:140; matched by `customerCode`, never by name). The collection and
  field names that function reads are UNVERIFIED — read them from that file; do not assume.
- Customers: Firestore collection `customers` (PHASE_71_RESULT.md:77). Name field name UNVERIFIED — read `src/types/index.ts`.
- Read-only Firestore pattern used before (Phase 73B): scratchpad script outside the repo, `.get()` only, firebase-admin
  from the project's node_modules, key `D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json`.
- Owner rulings (2026-12-07 unless dated):
  - P1 Pulse → LIMS field mapping: Machine Name → Machine/Equipment Name; Machine Type → Model; Dossier No → Dossier No.;
    Serial No → Serial No.; Manufacturer → Manufacturer (as written in Pulse, no normalising); Software → Software Name;
    Software Version → Software Version. Location, Asset Tag/ID and Type stay EMPTY. Not imported: Product Group,
    Technology, Technical/Commercial Account (used only to find the customer), Not In Use.
  - P2 Machines with an empty Serial No. are still listed and flagged incomplete; they are not dropped.
  - P3 A machine belongs to the customer named in Technical Account (where the machine is). Commercial Account is shown
    for information only.
  - P4 Customer name match, same as Express phase 73 (R1): exact = identical after ONLY U+00A0 → space, collapse repeated
    spaces, trim. Any other difference (case, punctuation, legal suffix) is NOT exact → report for the owner to confirm.
  - P5 Existing LIMS data is never changed. Where a LIMS instrument already exists, only fields that are EMPTY in LIMS may
    be filled (Phase 73 R2 rule, applied to instruments); a different non-empty value is listed as a conflict, not changed.
  - P6 Dossier No. is one number per machine for its whole life and must never be duplicated (Phase 68 ruling).
  - P7 Pulse accounts with no LIMS customer are only listed. Creating customers is NOT part of this phase.
  - Pulse names are English; no internet lookup is needed or allowed.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_90_PROMPT_PULSE_MATCH_REPORT.md — this file
  - docs/PHASE_90_PULSE_MACHINES.csv — the Pulse list
  - src/types/index.ts — the Customer interface only (field names)
  - src/services/customerInstrumentService.ts and src/services/customerInstrumentList.ts — instrument field names,
    required fields, key functions
  - src/services/customerEquipmentHistory.ts — `serialKeyOf` and what `buildEquipmentRows` reads (job source + fields)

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

## Task 1 — Gate (read only)
a) CSV: parse it as UTF-8 (BOM). It must have 12 columns, 515 data rows, 232 distinct Technical Account values and 73 rows
   with empty Serial No. Otherwise STOP and report the real numbers.
b) Write a scratchpad script (outside the repo) that reads with `.get()` only: every document in `customers`, every
   document in `customerInstruments`, and the job data that `buildEquipmentRows` uses (read that function to see which
   collection and fields — read only what is needed: customer code, item serial number, item name, job number, date).
   Before running it, show that the script contains no set/update/add/delete/batch/transaction/runTransaction call.
   Save results as JSON in the scratchpad.
c) Report: number of customers; number of stored instruments; number of jobs read and how many job items have a
   serial; the REAL field names for customer number, customer name, and for the instrument fields listed in the context.
Key file missing → STOP and ask the owner. Nothing else starts until this passes.

## Task 2 — Match the 232 Pulse accounts to LIMS customers (P3, P4)
Group A "Exact": Technical Account exact-equal (P4) to exactly one LIMS customer name.
Group B "Near — confirm": a likely LIMS match that is not exact: equal after ignoring case, punctuation and legal
  suffixes (Co.,Ltd / Co., Ltd. / Company Limited / Limited / Ltd / Public Company Limited / PCL / Corporation / Corp /
  (Thailand) / (Public)). List EVERY candidate. When unsure between B and C, choose B.
Group C "No LIMS customer": no likely match (P7).
Flag a LIMS customer that more than one Pulse account points to. Also list each account's Commercial Account value(s)
when they differ from the Technical Account.

## Task 3 — Check every Pulse machine against existing LIMS data (P5, P6)
Normalise the Pulse Serial with the same rule as `serialKeyOf` and the Pulse Dossier with `trim().toUpperCase()`.
For rows in group A, and for group B against its top candidate (mark "provisional"), classify the machine:
  1 "Already in register": a stored instrument with same customerCode + serialKey. List the stored values; list the fields
    that are EMPTY in LIMS and would be filled (with the Pulse value); list fields where LIMS has a different non-empty
    value as "Differs — LIMS kept".
  2 "In old jobs only": no stored instrument, but that customer's job items carry the same serialKey. Give job count and
    newest job number.
  3 "New": neither.
  4 "No Serial": cannot match by serial. List that customer's stored instruments and job-known serials whose Name/Model
    contains the Pulse Machine Name or Machine Type (case-insensitive) as "possible same machine — owner confirm";
    none → "New (no serial)".
For ALL rows (including group C), also flag:
  5 "Serial elsewhere": the same serialKey exists in a stored instrument or job item of a DIFFERENT customer — name it.
  6 "Dossier clash": the Pulse Dossier's key equals the dossierKey of any stored instrument other than the one matched in
    check 1 — name it. (P6)
  7 "Duplicate inside Pulse": the same serialKey twice for the same account, the same Dossier twice, or the same serialKey
    under different accounts.
Also compute, per row, "Missing after import": which required labels (Machine/Equipment Name, Dossier No., Serial No.,
Manufacturer, Model, Location) would still be empty if only P1 values were written. Location is always empty (P1).

## Task 4 — Report file
Write docs/PHASE_90_PULSE_MATCH_REPORT.xlsx, plain sheets, no formulas needed:
Sheet "Accounts" (232 rows, sorted by group then name): Pulse Technical Account | Group | LIMS customer no. | LIMS name |
  other candidates | Commercial Account (if different) | Machines in Pulse | Owner decision (blank: CM-xxxxx / Skip)
Sheet "Machines" (515 rows, sorted by account then Dossier): Pulse Dossier | Machine Name | Machine Type | Serial |
  Manufacturer | Software | Software Version | Technical Account | Group | LIMS customer no. | Class (1-4) | Flags (5-7) |
  Existing LIMS values / job details | Fields to fill | Differs — LIMS kept | Missing after import | Note | Owner decision (blank)
Use a spreadsheet library already in package.json or Python openpyxl in the scratchpad. Do NOT add a dependency. If neither
exists, write two UTF-8-with-BOM CSV files instead and say so.

## Task 5 — Report
Write docs/PHASE_90_RESULT.md containing: pre-work output; Task 1 output (counts, real field names, proof of no write
calls); number of accounts per group (must total 232); number of machines per class 1-4 (must total 515) and per flag 5-7;
LIMS customers pointed to by more than one account; number of rows missing each required label after import; whether the
app can store an instrument whose Serial No. is empty (read `saveCustomerInstrument` and the page route — report only,
do not change anything); distinct Pulse Manufacturer and Software values with counts; any fact in this prompt found wrong.

## Constraints
  - READ ONLY. No write of any kind to Firestore or Storage. No change to any file under src/, functions/, scripts/,
    package.json or firestore.rules.
  - New files allowed: docs/PHASE_90_PULSE_MATCH_REPORT.xlsx (or the two CSVs), docs/PHASE_90_RESULT.md, and scratchpad
    files outside the repo.
  - Do NOT add dependencies. Do NOT modify tests. Do NOT edit docs/PHASE_90_PULSE_MACHINES.csv.
  - Do NOT decide anything uncertain: put it in the report for the owner. Do NOT normalise Pulse values beyond what is
    written above. Do NOT search the internet.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
The owner opens docs/PHASE_90_PULSE_MATCH_REPORT.xlsx and sees all 232 Pulse accounts in sheet "Accounts" and all 515
machines in sheet "Machines", each machine with a class and flags; counts in PHASE_90_RESULT.md add up (232 / 515); the
RESULT shows the read script had no write calls. He then fills "Owner decision" for group B accounts and for rows flagged
"possible same machine", "Differs", "Serial elsewhere", "Dossier clash" or "Duplicate". Import is a later phase (90A).
