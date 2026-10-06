# Phase 47B — Public request form: pick the equipment type from the lab's list

## Model and effort
**Claude Opus 5.5 · Effort: High**
Adds a small public Cloud Function and changes one field of the public form. STOP if the
function could return anything other than equipment type names, or if the staff form
would change.

## Context for a fresh session
Previous: `docs/completed/PHASE_47A_RESULT.md`, "Noticed, not changed".

The problem: a signed-out customer cannot read `certificate_number_configs`, so the
public form's "Equipment type" is always free text. Customers type names that match no
certificate-number configuration. After conversion to a job, generating a certificate
number fails until staff rename the item.

Owner decisions (2026-10-06):
1. The public form lets the customer pick the equipment type from the lab's list.
2. If their instrument is not in the list, there is an **"Other (type it)"** choice with
   a text box. Staff fix the name when converting.

Design (planner's decision):
- Do NOT open `certificate_number_configs` to the public. Rules cannot hide fields, and
  each config holds prefixes and running counters.
- Instead, add a public callable that returns ONLY the active type names. This is the
  same pattern as `lookupCustomerByPortalCode`.

Verified facts (read 2026-10-06; locate by CONTENT, report actual lines):
1. `ServiceRequestModal.tsx`:
   - The load effect (~:249-256) calls
     `certificateNumberConfigService.subscribeToEquipmentNames(setCertificateEquipmentTypeNames)`
     in BOTH modes. Signed out it fails with permission-denied, so the list stays [].
   - `renderEquipmentTypeControl` (Phase 47A, ~:735-770) draws a select when the list is
     non-empty, else a text input. Card and table layouts both use it.
   - `equipmentTypeSelectOptions` (~:20-25) adds the current name when it is not in the
     list (labelled "(not in manager)").
2. `certificateNumberConfigService.subscribeToEquipmentNames` (~:316-345): the
   `certificate_number_configs` collection, `where('isActive','==',true)`, takes `name`,
   sorts alphabetically. The function must give the same list.
3. Functions:
   - `functions/src/customerPortal.ts` is the public onCall pattern (region
     asia-southeast1, `invoker: 'public'`).
   - Exports are in `functions/src/index.ts`.
   - On the owner's PC, deploys need `$env:FUNCTIONS_DISCOVERY_TIMEOUT=90` (Phase 46C
     deploy).
4. Rows added through "Add to request" (46B-2) and the serial-number lookup set `eq.name`
   from stored data, which may not be in the list.

## Prompt
```
Read first:
  - CLAUDE.md
  - docs/PHASE_47B_PROMPT_PUBLIC_EQUIPMENT_TYPE_LIST.md — this file
  - functions/src/customerPortal.ts, functions/src/index.ts
  - src/components/ServiceRequestModal.tsx — load effect and renderEquipmentTypeControl
  - src/services/certificateNumberConfigService.ts — subscribeToEquipmentNames

## STOP GATE — FIRST, BEFORE ANYTHING ELSE
This prompt runs ONLY in Claude Code on the owner's own PC, in
C:\Users\seela\Desktop\LIMS-New. A cloud/web session or a fresh clone from GitHub is
the WRONG copy.
STOP at once, change nothing, and reply only "Wrong copy — run this in Claude Code on
the PC folder C:\Users\seela\Desktop\LIMS-New" if ANY of these is true:
  - the working directory is not C:\Users\seela\Desktop\LIMS-New
  - `git log --oneline -1` does not start with 39a7f66
  - docs/completed/PHASE_47A_RESULT.md is missing
NEVER suggest, ask for or run: commit, push, pull, clone, stash, checkout/switch of a
branch, `git rm`, or moving the work to a cloud/remote session. The owner commits
himself. The uncommitted 47A change to ServiceRequestModal.tsx is expected.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    git log --oneline -3
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path.

## Task 1 — Baseline
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`, `npm run build`.
Expected 104 files / 2160 tests, all clean. Else STOP.

## Task 2 — The function
NEW functions/src/equipmentTypes.ts, exported from index.ts:
  listEquipmentTypeNames = onCall({ region: 'asia-southeast1', invoker: 'public' }, …)
  - No auth, no input.
  - Query certificate_number_configs where isActive == true.
  - Return { names: string[] }: non-empty trimmed `name` values, de-duplicated, sorted
    with localeCompare (same as fact 2).
  - Build the array from `name` ONLY. Never return or log any other field.
  - logger.info one line with the count.

## Task 3 — Client
NEW src/services/equipmentTypeService.ts: `listPublicEquipmentTypeNames(): Promise<string[]>`.
It creates the callable INSIDE the function and returns [] on any error (logged).

Pure helper, NEW src/utils/equipmentTypeChoice.ts:
  OTHER = '__other__'
  typeChoice(name, names) -> { selected: string, otherText: string }
    - name '' -> { '', '' }
    - name in names -> { name, '' }
    - name not in names -> { OTHER, name }
NEW src/utils/__tests__/equipmentTypeChoice.test.ts covering those three cases plus
trimming.

ServiceRequestModal, PUBLIC (standalone) form only:
  - Load the list once with listPublicEquipmentTypeNames instead of
    subscribeToEquipmentNames. The staff form keeps its subscription unchanged.
  - Equipment type control, card AND table layouts (through renderEquipmentTypeControl):
    - list non-empty: a required select of the names, plus a last option
      "Other (type it)".
    - Choosing "Other" shows a required text box in the same cell or field. Its text is
      what is stored in eq.name.
    - A row whose eq.name is not in the list (fact 4) opens as "Other" with the text
      filled (typeChoice). The "(not in manager)" option is NOT used on the public form.
    - Switching from "Other" back to a listed name stores that name.
    - list empty (function unreachable): a plain required text input, as today.
  - What is submitted stays a single eq.name string. No new field is stored.
Staff form: no change at all.

## Task 4 — Checks
`npm test`, `npx tsc --noEmit`, `npm --prefix functions run build`, `npm run build`. All clean.
No existing test modified.
If the dev server runs: open /request-service signed out. Before the function is
deployed the list is empty, so check that the text-input fallback still works. Report.

## Task 5 — Report
docs/PHASE_47B_RESULT.md:
  - pre-work;
  - full diff;
  - test counts and builds;
  - the exact JSON the function returns;
  - anything in this prompt that proved wrong;
  - owner deploy steps IN THIS ORDER:
    1. `$env:FUNCTIONS_DISCOVERY_TIMEOUT=90` then
       `firebase deploy --only functions:listEquipmentTypeNames`
    2. `gcloud run services get-iam-policy listequipmenttypenames --region=asia-southeast1`
       — if there is no allUsers -> roles/run.invoker binding:
       `gcloud run services add-iam-policy-binding listequipmenttypenames
        --region=asia-southeast1 --member=allUsers --role=roles/run.invoker`
    3. PowerShell check, signed out (expect the names only):
       `Invoke-RestMethod -Uri "https://asia-southeast1-scs-lims.cloudfunctions.net/listEquipmentTypeNames" -Method Post -ContentType "application/json" -Body '{"data":{}}'`
    4. Hosting.
  - owner checks:
    (a) public form, signed out: Equipment type is a dropdown of the lab's types, with
        "Other (type it)" last;
    (b) choose Other, type a name, submit: the request shows that name in Pending Jobs;
    (c) "Add to request" an instrument whose type is not in the list: it shows as Other
        with the name filled;
    (d) staff form: unchanged.

## Constraints
  - Touch ONLY: functions/src/equipmentTypes.ts (new), functions/src/index.ts,
    src/services/equipmentTypeService.ts (new), src/utils/equipmentTypeChoice.ts (new),
    its test (new), src/components/ServiceRequestModal.tsx, docs/PHASE_47B_RESULT.md.
  - No rules change. No change to certificateNumberConfigService or the staff form.
  - Do NOT add dependencies. Do NOT modify existing tests.
  - Do NOT deploy, commit or push.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
1. `docs/PHASE_47B_RESULT.md` shows tests and all builds clean, and only the listed files
   changed.
2. After the deploy steps: the PowerShell check returns names only, and checks a–d pass.
