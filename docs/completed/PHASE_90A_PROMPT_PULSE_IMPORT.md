# Phase 90A — Import Pulse machines into the customer instrument register

## Model and effort
**Claude Opus 5.5 · Effort: High**
This is a one-time write to the production Firestore. The hard part is not code; it is putting every machine under the
right customer and in exactly the shape the app writes itself. Mistakes are silent: a wrong customer or a wrong field
name just looks like normal data. Stop, do not work around, if: the document shape the app writes differs from the
13 fields listed below; a stored instrument and a job-known serial with the same Serial No. would show as TWO entries;
any planned machine already exists (same Serial key under that customer, or same Dossier key anywhere); or the plan does
not come to exactly 256 rows.

## Context for a fresh session
- Series status: docs/PHASE_90_STATUS.md. Previous phase: docs/completed/PHASE_90_RESULT.md (read-only match report).
- Facts below come from PHASE_90_RESULT (Claude Code's own reading on 2026-12-07); confirm each before relying on it:
  - Customer number = the `customers` document id (CM-xxxxx); stored `customerCode` exists on 1 of 271 docs only.
  - Stored instrument fields (`toInstrument`, src/.../customerInstrumentService.ts:42): customerCode, serialNumber,
    serialKey, name, dossierNo, dossierKey, assetTag, manufacturer, model, type, location, softwareName,
    softwareVersion (+ createdAt/By, updatedAt/By, photos). `saveCustomerInstrument` (:130) writes with addDoc.
  - serialKeyOf = trim + toUpperCase (customerEquipmentHistory.ts:138-140); dossierKeyOf the same (customerInstrumentList.ts:66).
  - Empty serialKey is skipped by buildInstrumentList (customerInstrumentList.ts:159) — so no row may have an empty Serial.
  - Admin SDK: firebase-admin 14 — use `firebase-admin/app` + `firebase-admin/firestore` (`admin.credential` is undefined).
    Key file: D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json
- Inputs (in docs/, do not edit either): PHASE_90_PULSE_MACHINES.csv (515 rows, UTF-8 BOM) and
  PHASE_90A_DRAFT_DECISIONS.xlsx (owner approved 2026-12-07 as drafted: sheets Accounts, Machines, Name map).

The problem: 256 customer machines exist in ZwickRoell Pulse but not in the LIMS register. The owner has ruled which
ones, under which customer, and how each field is filled (rules R1-R10 below).

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_90A_PROMPT_PULSE_IMPORT.md — this file
  - docs/completed/PHASE_90_RESULT.md — sections 2 and 5 only (field names, empty-serial behaviour)
  - src/**/customerInstrumentService.ts — toInstrument and saveCustomerInstrument only (exact document shape)
  - src/**/customerInstrumentList.ts — buildInstrumentList only (how stored + job-known rows merge)
Do NOT survey anything else. Work ONLY in the local folder C:\Users\seela\Desktop\LIMS-New — never GitHub/cloud copies.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Do not commit, stash, or require a clean tree.

## Owner rulings (R1-R10) — apply exactly
R1 Customer: Accounts sheet. Group A -> "LIMS customer no."; group B -> "Owner decision" (a CM-xxxxx or Skip);
   group C -> not imported. Skip -> not imported.
R2 Exclude machine rows where: CSV "Not In Use" = Yes; Machines sheet "Owner decision" = Skip; Class starts with "1"
   (already in register); CSV "Product Group" = "Others UZ".
R3 Name = Name map sheet: "Owner edit" if filled, else "DRAFT Machine/Equipment Name", looked up by CSV Product Group
   (empty Product Group = row "(empty)").
R4 Type = CSV "Machine Name" (as written).
R5 Model = '' (empty).
R6 Manufacturer: any of "ZwickRoell GmbH & Co. KG", "ZwickRoell Testing Systems GmbH",
   "ZwickRoell Testing Systems Co. Ltd.", "Zwick Roell Group" -> "Zwick/Roell"; anything else exactly as in the CSV
   (empty stays empty).
R7 Serial No. = CSV "Serial No"; if empty -> the CSV "Dossier No".
R8 Dossier No. = CSV "Dossier No". Software name / version = CSV "Software" / "Software Version".
R9 Location = '', Asset Tag = ''. No photos.
R10 Existing LIMS data is never changed: no update, no delete, no customer created.
Expected after R1-R2: 256 machines under 104 customers (class 3: 225, class 4 no-serial: 24, class 2 job-known: 7).

## Task 1 — Dry run (GATE: nothing is written until the owner says OK)
1. Confirm from the code the exact fields saveCustomerInstrument writes, including what createdAt/createdBy/
   updatedAt/updatedBy hold (timestamp kind; display name or user id?). Report with file:line.
   If createdBy/updatedBy hold a display name, the script will use "Pulse import (Phase 90A)".
   If they hold a user id or anything else, report the options and STOP.
2. Confirm from buildInstrumentList (file:line) that a stored instrument and a job item with the same serialKey under
   the same customer appear as ONE entry. If not, STOP.
3. Write a script in a scratchpad OUTSIDE the repo (as Phase 90 did). It must, with .get() reads only:
   apply R1-R10, read customers / customerInstruments fresh, and check for every planned row:
   customer id exists; no stored instrument of that customer has the same serialKey; no stored instrument anywhere has
   the same dossierKey; no duplicate serialKey or dossierKey inside the plan; serial not empty.
   Prove read-only with the same grep Phase 90 used (no .set/.update/.add/.delete/.create/.commit/batch/transaction).
4. Write docs/PHASE_90A_IMPORT_PLAN.csv (UTF-8 BOM, one row per machine): customer id, customer name, every field to be
   written (R3-R9), Pulse account, class, and "check" (OK or the problem).
5. Print counts: rows, customers, per class, per Name. If rows != 256 or any check is not OK, STOP and report.
6. STOP. Tell the owner: "Plan ready — open docs/PHASE_90A_IMPORT_PLAN.csv. Type OK to write 256 instruments."
   Do not continue without that exact OK in this session.

## Task 2 — Write (only after the owner's OK)
1. Re-run all Task 1 step 3 checks fresh, immediately before writing. Any failure -> write nothing, STOP.
2. Create the 256 documents in `customerInstruments` with auto ids, in exactly the shape saveCustomerInstrument writes
   (same field names, same timestamp kind). Use one batched write (256 < 500) so it is all-or-nothing.
3. Add a "docId" column to docs/PHASE_90A_IMPORT_PLAN.csv with each new document id.
4. Read back: count customerInstruments (expect 7 + 256 = 263) and compare every written field with the plan;
   confirm the 7 pre-existing documents are byte-for-byte unchanged (compare with values read in Task 1).

## Task 3 — Report
Write docs/PHASE_90A_RESULT.md containing: pre-work output; Task 1 findings with file:line (document shape, createdBy,
merge check); the read-only grep output; plan counts (rows, customers, per class, per Name); the 4 excluded Others UZ
machines (Dossier, account) so the owner can add them by hand; Task 2 write output, read-back counts and the
unchanged-7 check; per-customer count of new instruments; the full script text; anything in this prompt found wrong.
Then: rename docs/PHASE_90_STATUS.md to docs/PHASE_90A_STATUS.md and mark 90A done in its table (only if Task 2
completed); do not move any other file.

## Constraints
  - Firestore writes: ONLY Task 2 step 2, ONLY new documents in customerInstruments. No updates, no deletes,
    no other collection, no Storage.
  - Do not touch src/, functions/, scripts/, package.json, firestore.rules, tests. No dependencies added
    (Python openpyxl in the scratchpad is fine, as in Phase 90).
  - Do not edit PHASE_90_PULSE_MACHINES.csv or PHASE_90A_DRAFT_DECISIONS.xlsx.
  - Do not commit. Local folder only — never GitHub/cloud.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. Claude Code stopped once with docs/PHASE_90A_IMPORT_PLAN.csv showing 256 rows, all "OK", and wrote only after you typed OK.
2. In the app, the Customers list Instruments count rises; open Continental Tyres (CM-26034) or Siam City Cement
   (CM-26202): the new machines are listed with Name (e.g. Universal Testing Machine), Type = Pulse machine name,
   Model empty, Manufacturer Zwick/Roell, marked Incomplete; old instruments look exactly as before.
3. docs/PHASE_90A_RESULT.md reports 263 instruments after the write and the 7 old ones unchanged.
