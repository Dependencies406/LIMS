# Phase 49I2 — script that creates a recorder template (draft) from a template file

## Model and effort
**Claude Opus 5.5 · Effort: High**
One new admin script plus its test, and no app code change. The script writes to the live
database, so it must be report-only unless `--apply` is given. It must also write exactly what the
Template Builder's own create writes. Proving that sameness is the gate (Task 1).
**Stop, do not work around:** if the sameness cannot be proven without changing app code, stop and
report. Never run the script against Firestore in this session (there is no key here anyway).

## Context for a fresh session
- Previous phase: `docs/PHASE_49I_RESULT.md`. The Force template is
  `src/services/__tests__/fixtures/forceIso7500Template.ts` (export `FORCE_TEMPLATE`, with
  `equipmentTypeId: ''`). It is proven against the Excel by `phase49iForceTemplate.test.ts`.
- Owner decisions (2026-10-11): the template goes into LIMS through a script, not typed by hand.
  The script must work for any future template file, not only Force. The draft is tied to the
  equipment type **"Universal Testing Machine"**. The owner downloads a service-account key himself
  and keeps it outside the project folder.
- Verified anchors:
  - `src/services/recorderTemplateService.ts:312-338` `createTemplate`: refuses a blank name or a
    missing equipmentTypeId, then `templateToDocument({...template, status: 'draft', version: 0, …})`,
    with `createdAt`/`updatedAt` = `serverTimestamp()`, written by `setDoc` to a new doc in
    `recorderTemplates`. `templateToDocument` (:177-226) is NOT exported and runs
    `stripUndefinedDeep` (:162).
  - `scripts/migrateStandardUncertaintyToConstants.ts:1-60`: the project's pattern for a write
    script. It is report-only by default, `--apply` writes, and it uses `GOOGLE_APPLICATION_CREDENTIALS`
    with `firebase-admin/app` + `firebase-admin/firestore` (modular imports only; firebase-admin 14
    has no legacy namespace).
  - `scripts/reportEquipmentTypeNames.ts:3-4`: `certificate_number_configs` IS the equipment type
    (ADR-012).
  - `package.json` scripts run these with `tsx` (e.g. `"migrate:std-constants": "tsx scripts/…"`).
  - `.gitignore:49` ignores `*service-account*.json`.
- `npm test` and `npx tsc --noEmit` cover only `src/`. So the test goes under `src/` and imports
  the script.

## Prompt
```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_49I2_PROMPT_IMPORT_TEMPLATE.md — this file
  - src/services/recorderTemplateService.ts — createTemplate, templateToDocument (read only)
  - scripts/migrateStandardUncertaintyToConstants.ts — the write-script pattern to copy
  - src/services/__tests__/fixtures/forceIso7500Template.ts — the template file to import
  - an existing test that mocks Firestore for recorderTemplateService (find it by name in
    src/services/__tests__/; reuse its mock, do not write a new one)
  - src/pages/RecorderTemplatesListPage.tsx — what the screen puts in createdBy when creating
Do not survey anything else. Work only in C:\Users\seela\Desktop\LIMS-New on this PC.
Never use GitHub or any cloud copy. Do not commit, and do not ask the owner to commit.

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status --short | Measure-Object -Line
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE the project).
Expected branch: feature/trace-ui. Record test and tsc counts with `npx vitest run` and
`npx tsc --noEmit`.

## Task 1 — GATE: the script writes what the builder writes
Nothing else starts until this passes.

Create scripts/importRecorderTemplate.ts. Usage:
    npm run import:template -- --file <path> --export <name> --equipment-type "<name>" --by <email> [--apply]
Behaviour, in order:
  1. Load the named export from the file (a RecorderTemplate, e.g. FORCE_TEMPLATE).
  2. verifyTemplate must give no issues; otherwise print them and stop. Nothing is written.
  3. Find the equipment type in certificate_number_configs by exact name. If there is not exactly
     ONE match, print what was found and stop.
  4. Find the user whose email equals --by. Use the same value the screen puts in createdBy (read
     RecorderTemplatesListPage.tsx). If there is not exactly ONE match, stop.
  5. If ANY template (any status) in recorderTemplates already has the same name, stop. Never
     update or overwrite.
  6. Build the document: the same content createTemplate would write for this template with that
     equipmentTypeId and createdBy (status 'draft', version 0), with createdAt and updatedAt as
     the admin SDK's server timestamp.
  7. Without --apply: print a short report (template name, equipment type id and name, createdBy,
     counts of sections, columns, custom functions, summary fields, rounds, record inputs,
     directions, direction inputs) and the line "Report only - nothing written. Add --apply to
     write." With --apply: write ONE new document to recorderTemplates and print its id.
  It never publishes and never touches recorderTemplateVersions, recorderTemplateActiveLocks or any
  other collection. main() runs only when the file is executed, not when it is imported. Keep the
  steps as exported functions that take the database as a parameter, so the test can pass a fake.

Add ONE line to package.json "scripts":
    "import:template": "tsx scripts/importRecorderTemplate.ts"

Create src/services/__tests__/phase49i2ImportTemplate.test.ts proving, with a fake database:
  a. For FORCE_TEMPLATE, the document the script builds equals, key for key, the document
     recorderTemplateService.createTemplate writes (captured through the existing Firestore mock).
     The only exception is createdAt/updatedAt, which must be server-timestamp sentinels in both.
     This must hold with no change to recorderTemplateService.ts.
  b. Without --apply, nothing is written.
  c. With --apply, exactly one document is written, to recorderTemplates, with status 'draft' and
     version 0. No other collection is written.
  d. It stops, and writes nothing, when: the name already exists (draft, active or archived); the
     equipment type matches 0 or 2 names; the email matches 0 or 2 users; verifyTemplate has issues.
Report the test output. If (a) cannot be proven without changing app code, STOP and report.

## Task 2 — Owner's guide (Thai)
Write docs/PHASE_49I2_GUIDE_IMPORT_TEMPLATE.md in Thai, plain steps:
  1. Download the key: Firebase Console → Project settings → Service accounts → Generate new
     private key. Save it OUTSIDE the project folder, e.g. C:\Users\seela\keys\, with a name
     containing "service-account". Never commit it, never send it to anyone.
  2. In PowerShell, in the project folder:
       $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
       npm run import:template -- --file src/services/__tests__/fixtures/forceIso7500Template.ts --export FORCE_TEMPLATE --equipment-type "Universal Testing Machine" --by <your LIMS login email>
     Read the report. If it is right, run the same line again with --apply at the end.
  3. Open the Template Builder. "Force ISO 7500-1" is listed as a draft. Press Verify (expect
     green), then do the Test Data check in docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md step 10.
     Do NOT Publish.
  4. What each stop message means and what to do.
  5. How to delete the key later if no longer wanted (Google Cloud Console → IAM & Admin →
     Service accounts → the account → Keys → delete), and to delete the local file.
Use the real names of the screens. Read them where needed; do not guess.

## Task 3 — Report
Write docs/PHASE_49I2_RESULT.md: pre-work output; test and tsc counts before/after; files
changed with reasons; the test output; the exact package.json line added; anything in this prompt
that proved wrong.

## Constraints
  - Touch ONLY: scripts/importRecorderTemplate.ts (new), package.json (the one line),
    src/services/__tests__/phase49i2ImportTemplate.test.ts (new), the guide and the RESULT.
  - No change to any other file, including recorderTemplateService.ts and the 49I fixtures.
  - Do NOT modify existing tests. Do NOT add dependencies (firebase-admin and tsx exist).
  - Do NOT run the script against Firestore. No dev server, no browser. No commit.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when
- `docs/PHASE_49I2_RESULT.md` shows the new test green (a–d), the test count went up only by the
  new tests, tsc has 0 errors, and only the five allowed files changed.
- You follow the guide. The report run writes nothing, and the `--apply` run creates
  "Force ISO 7500-1" as a draft under Universal Testing Machine. Verify is green and the Test Data
  numbers match the 49I guide.
