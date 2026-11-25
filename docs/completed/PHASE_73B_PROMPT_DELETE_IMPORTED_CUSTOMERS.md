# Phase 73B — Permanently delete 48 Express-imported customers (production write)

## Model and effort
**Claude Opus 5.5 · Effort: High**
This phase permanently deletes documents from the production Firestore. Nothing in the app shows an error if it goes
wrong: a wrong delete just makes a customer disappear. The hard part is the gate. Read everything first, prove that
each customer has nothing linked to it, show the owner the names and **wait for his confirmation**, then back up,
check the backup, and only then delete. STOP (do not work around) if any of these happens:
- the key file is missing
- a target code does not exist, or is outside CM-26048 … CM-26315
- the backup cannot be read back complete
- any stated fact in this prompt is wrong

## Context for a fresh session
- Previous phase: `docs/completed/PHASE_73A_RESULT.md`. It created 268 customers **CM-26048 … CM-26315** from the
  Express list on 2026-11-06, and the customer count went from 50 to 318. That figure is from 2026-11-06; the count
  today is unverified, so Task 1 reads it.
- The customer number is the document id in `customers`. It is not a stored field
  (`src/services/customerService.ts:49`, `functions/src/customerPortal.ts:202-204`).
- Things that point at a customer, verified in code:
  - `jobs.customerCode`: `src/types/index.ts:230-235`, queried in `functions/src/customerPortal.ts:207`.
    Soft-deleted jobs stay in `jobs` with `isDeleted: true` (`src/pages/RecycleBinPage.tsx:75`).
  - `customerInstruments.customerCode`: collection name at `src/services/customerInstrumentService.ts:36`, queried at
    `:73-76`.
  - `serviceRequests.customerCode` is optional (`src/types/index.ts:390-394`).
  - Customer-owned subcollections `customers/{id}/attachments` and `customers/{id}/serviceRequests`, and Storage
    `customers/{id}/**`: `src/dataLifecycle/firestoreOwnership.ts:122-131`.
  - Storage bucket: `VITE_FIREBASE_STORAGE_BUCKET` in `.env`. The fallback is `scs-lims.firebasestorage.app`
    (`src/config/firebase.ts:17`).
- Customer numbering settings live in `system/customerIdSettings` (`currentSequence` was 316 after 73A,
  `PHASE_73A_RESULT.md:81`). **This phase does not change it**, so deleted numbers are never reused.
- The problem: the owner wants these 48 customers removed from the system **permanently** (owner ruling 2026-11-10).
  Rulings:
  - **R1** Hard delete. A JSON backup of every deleted doc is kept in the repo.
  - **R2** A customer that has **anything** linked to it is **skipped and reported**, not deleted.
  - **R3** The list is 47 unique codes from the owner's message (CM-26061 was listed twice) plus CM-26261 = **48**.

### The 48 target codes (sorted)
```
CM-26049 CM-26050 CM-26055 CM-26060 CM-26061 CM-26076 CM-26077 CM-26085
CM-26087 CM-26110 CM-26111 CM-26112 CM-26116 CM-26131 CM-26133 CM-26135
CM-26158 CM-26160 CM-26166 CM-26184 CM-26191 CM-26192 CM-26196 CM-26201
CM-26207 CM-26210 CM-26212 CM-26232 CM-26237 CM-26239 CM-26242 CM-26243
CM-26244 CM-26249 CM-26251 CM-26253 CM-26254 CM-26258 CM-26261 CM-26262
CM-26267 CM-26283 CM-26292 CM-26295 CM-26304 CM-26305 CM-26306 CM-26311
```

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified) and RULE 2/7
  - docs/PHASE_73B_PROMPT_DELETE_IMPORTED_CUSTOMERS.md — this file (the 48 codes are in it)
  - docs/completed/PHASE_73A_RESULT.md — how 73A reached Firestore (key, firebase-admin, transactions)
Nothing else. Do not survey the codebase; the map is in this file.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)

    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List

Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui
A second worktree (claude/phase-75-email-code-login-5aad3b, prunable) was seen on
2026-11-10. Report it; do NOT touch, prune or remove it.
Work ONLY in C:\Users\seela\Desktop\LIMS-New. Do not commit; do not deploy.
Key file: D:\key\scs-lims-firebase-adminsdk-fbsvc-9b6e71e247.json (missing → STOP, ask).
All scripts live in the session scratchpad, NOT the repo. Use firebase-admin from
the project's node_modules, as 73A did.

## Task 1 — Gate: read-only check (NO writes). Nothing else starts until this passes.
Before each run, grep the read script for
  \.(set|update|add|delete|create|batch|runTransaction|bulkWriter|recursiveDelete|save|deleteFiles)\(
It must have no match. Report the grep output.

1. Count all docs in `customers` (= N_before). Read `system/customerIdSettings`
   and record currentSequence.
2. For each of the 48 codes: `customers/<code>` must exist, and the code must lie in
   CM-26048 … CM-26315. If either fails → STOP and report.
3. For each code, look for links. A code is LINKED if ANY of these is non-zero:
   a. `jobs` where customerCode == code (include isDeleted jobs)
   b. `customerInstruments` where customerCode == code
   c. `serviceRequests` where customerCode == code
   d. any subcollection of `customers/<code>` (use listCollections() on the doc ref,
      do not assume only attachments/serviceRequests)
   e. any file in the Storage bucket under prefix `customers/<code>/`
   f. Safety net: list ALL root collections (db.listCollections()). For every
      collection not already covered above, query `customerCode in [...]` and
      `customerId in [...]` in chunks of ≤30 codes. Report each collection name and
      its hit count, even when the count is 0.
4. Print one table, sorted by code, with these columns:
   code | name | address (first 60 chars) | jobs | instruments | serviceRequests | subcollections | storage files | other hits | DELETE or SKIP (reason)
   Then print totals: how many DELETE and how many SKIP.
5. STOP HERE. Show the table to the owner and wait. Continue to Task 2 ONLY after
   the owner replies with the word "confirm". Any other reply → do not write.

## Task 2 — Backup (after "confirm")
1. Write docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json with every DELETE
   doc: { id, path, data, updateTime }. Write each Timestamp as
   { "_seconds", "_nanoseconds", "iso" } so it can be restored exactly. Include
   the Task 1 table and the backup time (UTC) at the top level.
2. Read the file back from disk. Check that it has exactly the DELETE count of
   entries. Each entry's data must deep-equal a fresh .get() of that doc.
   Any mismatch → STOP, nothing is deleted.

## Task 3 — Delete
For each DELETE code, one at a time, in one transaction (maxAttempts: 1, no retries):
  - Re-read customers/<code>. It must exist and its updateTime must equal the backup.
  - Re-run checks 3a–3c inside the transaction (tx.get(query.limit(1))). All must be 0.
  - Then tx.delete(customers/<code>). Delete ONLY that document.
If a check fails, do not delete that code. Mark it SKIP (changed after the gate) and
continue with the next code. Log every outcome to write_log.jsonl in the scratchpad.

## Task 4 — Read-back (.get() only)
  a. Every deleted code: customers/<code> does not exist.
  b. Every SKIP code: the doc still exists and is unchanged since Task 1.
  c. Count of `customers` = N_before − deleted count.
  d. system/customerIdSettings is unchanged, including currentSequence.
Any FAIL → STOP and report. Do not try to fix it.

## Task 5 — Report
Write docs/PHASE_73B_RESULT.md containing:
  - The pre-work output (branch, worktrees, git status, node processes, with full paths)
  - The Task 1 grep result and the full Task 1 table with totals
  - The owner's confirmation (quote his reply)
  - The backup's full path, its entry count, and the read-back check result
  - The delete counts: deleted / skipped / failed, the first and last time (UTC), and the log path
  - The Task 4 checks a–d, each PASS/FAIL with numbers (N_before → N_after)
  - The SKIP list with the reason for each
  - Anything in this prompt that turned out to be wrong

## Constraints
  - Writes are allowed to two places only: delete() on customers/<code> for codes
    marked DELETE, and the two new repo files
    (docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json, docs/PHASE_73B_RESULT.md).
  - Do NOT use recursiveDelete, deleteFiles, batch deletes, or firestoreDeletionService.
  - Do NOT touch jobs, customerInstruments, serviceRequests, Storage,
    system/customerIdSettings, or any other customer.
  - Do NOT modify any file under src/, functions/, scripts/, or firestore.rules.
    Do NOT modify package.json or any test. Do NOT add dependencies.
  - Do NOT commit, push, deploy, or touch any worktree or branch.
  - Never write before the owner's "confirm".
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_73B_RESULT.md` shows deleted + skipped = 48, Task 4 a–d all PASS, and the backup path.
2. `docs/completed/PHASE_73B_DELETED_CUSTOMERS_BACKUP.json` exists and has one entry per deleted customer.
3. The owner opens the customer list in the app and finds none of the deleted codes; every SKIP code is still there.
