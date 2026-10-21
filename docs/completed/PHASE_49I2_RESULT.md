# Phase 49I2 — Result: the import script writes what the builder writes (gate green)

**Date:** 2026-10-11 · **Branch:** `feature/trace-ui` (HEAD 53d04b2 plus uncommitted work) ·
**Folder:** `C:\Users\seela\Desktop\LIMS-New` · Nothing committed, pushed or deployed.

**The script was never run against Firestore.** Every local run of it (see "Command line") ran with
`GOOGLE_APPLICATION_CREDENTIALS` empty, which I checked in the same command. Each run stopped before
any connection was made.

**Outcome:**
- The Task 1 gate (a–d) is green: 21 new tests.
- Tests went from 2976 to **2997 passing** (+21). The last three full runs were all green. One
  earlier full run had **1 failure I could not identify**, so please read "Test runs" below.
- `npx tsc --noEmit`: **0 errors** before and after.
- Only the five allowed files changed.

The prompt had **two errors**:
- The guide's `npm run … -- …` command does not work in your PowerShell.
- `tsc` does not see the test or the script.

See "What in the prompt proved wrong".

---

## Pre-work output

```
git branch
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

git worktree list
C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]

git status --short | Measure-Object -Line
Lines : 176   (181 after: package.json M, plus the script, the test, the guide and this report)

node.exe processes (full command lines)
PID 32528  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
PID 22376  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
PIDs 37624, 11148, 224, 18808: the PDF MCP server (@modelcontextprotocol/server-pdf --stdio, npm cache)
```

- The dev server (vite, PID 22376) runs from `C:\Users\seela\Desktop\LIMS-New`.
- Nothing runs from `LIMS-New-Backup`.
- The dev server was not started or stopped.

## Tests and tsc

| | Before | After |
|---|---|---|
| Test files | 161 passed | 162 passed |
| Tests | **2976 passed, 0 failing** | **2997 passed, 0 failing** (see "Test runs") |
| `npx tsc --noEmit` | 0 errors | 0 errors |

2997 = 2976 + 21 (`phase49i2ImportTemplate.test.ts`). No existing test was edited.

### Test runs
I ran the full suite four times after the work was done:
- **First run: 1 failed, 2996 passed.** I kept only the summary lines of that run, so I do not know
  which test it was.
- **The next three runs: 2997 / 2997 passed.**

I ran the new test file 10 times on its own, and it passed 21/21 every time. My guess is a
timing-sensitive test elsewhere under load, but **I have not confirmed which test failed**. If it
shows up again, the name is in the `FAIL` line of `npx vitest run`.

## Files changed (the five allowed)

| File | Why |
|---|---|
| `scripts/importRecorderTemplate.ts` (new) | The script. Exported steps take the database as a parameter. `main()` runs only when the file is executed. |
| `package.json` (one line) | `"import:template": "tsx scripts/importRecorderTemplate.ts"` |
| `src/services/__tests__/phase49i2ImportTemplate.test.ts` (new) | The gate tests a–d, plus argument and file-loading tests (21). |
| `docs/PHASE_49I2_GUIDE_IMPORT_TEMPLATE.md` (new) | The owner's guide, in Thai. |
| `docs/PHASE_49I2_RESULT.md` (new) | This report. |

The exact `package.json` change (from `git diff`):

```diff
-    "migrate:std-constants": "tsx scripts/migrateStandardUncertaintyToConstants.ts"
+    "migrate:std-constants": "tsx scripts/migrateStandardUncertaintyToConstants.ts",
+    "import:template": "tsx scripts/importRecorderTemplate.ts"
```

The added line is `"import:template": "tsx scripts/importRecorderTemplate.ts"`. The line above it
only gained a comma.

**Unchanged.** SHA-256 hashes were recorded before writing the test and again after the final run,
and they are identical:

| File | SHA-256 (before = after) |
|---|---|
| `recorderTemplateService.ts` | `78d457eb…5d973c0d` |
| `forceIso7500Template.ts` | `2ec40fd6…1f520f694daa` |
| `forceIso7500Excel.ts` | `e1d8ddbf…92b577234920812b94d58663baa690be0bb6391` |
| `fakeFirestore.ts` | `e937b787…e76bf565` |

`git status` shows no other new or changed path.

## How the script works

Usage (Windows PowerShell — `npm.cmd`, see "What in the prompt proved wrong" 1):

```
npm.cmd run import:template -- --file <path> --export <name> --equipment-type "<name>" --by <email> [--apply]
```

It first prints the five options exactly as it received them. Then it runs these steps in order,
and stops at the first failure with `STOPPED - nothing written.`:

0. **Options.** Every option must be present. If any is missing it says so, with a hint to use
   `npm.cmd`. It then loads the named export from the file through `import(pathToFileURL(...))`.
   - It checks that `GOOGLE_APPLICATION_CREDENTIALS` is set **before** connecting. That way a missing
     key never falls back to some other credential on this computer.
   - It refuses a blank name, as `createTemplate` does.
1. **Verify.** `verifyTemplate` must find no issues; otherwise it prints them.
2. **Equipment type.** It searches `certificate_number_configs` with `where('name', '==', …)` and
   **counts only `isActive === true`**, because the New template dialog offers only active types
   (`getActiveConfigs`, RecorderTemplatesListPage.tsx:41). It needs exactly 1. Otherwise it prints
   every config with that name and its `isActive`.
3. **User.** It searches `users` with `where('email', '==', --by)` and needs exactly 1. Otherwise it
   prints every match.
   - The screen's `createdBy` is `currentUser?.uid` (RecorderTemplatesListPage.tsx:71).
   - `currentUser` comes from `userService.ensureUserDocument(firebaseUser.uid, …)`, which reads
     `users/{uid}` (AuthContext.tsx:48-50, userService.ts:517).
   - So the uid is the `users` document id. The script writes it to both `createdBy` and `updatedBy`,
     as the screen does.
4. **Name check.** It searches `recorderTemplates` with `where('name', '==', name)`, with no status
   filter. Any match stops the run. It never updates or overwrites.
5. **Build the document.** This is `templateToDocument` and `stripUndefinedDeep` restated field for
   field, because neither is exported:
   - `{ ...template, status: 'draft', version: 0 }`, with `description` written only when defined;
   - the chosen `equipmentTypeId` and uid. The file's own `''` and `'phase49i'` are not used, and
     neither is its `id`;
   - `createdAt` and `updatedAt` as `FieldValue.serverTimestamp()`.
6. **Report or write.** Without `--apply` it prints the report and
   `Report only - nothing written. Add --apply to write.` With `--apply` it writes **one**
   `recorderTemplates/{auto id}` document with `.set` and prints
   `Written: recorderTemplates/<id> (draft). Not published.`

The script never touches `recorderTemplateVersions`, `recorderTemplateActiveLocks` or any other
collection.

## Task 1 — the gate: GREEN

The fake is the existing `fakeFirestore.ts`, through the same `vi.mock('../firebase', …)` that
`recorderTemplateService.test.ts` uses. **One addition:** its `setDoc` is wrapped in `vi.fn(...)`.
The fake's `setDoc` turns the `serverTimestamp()` sentinel into a Timestamp before storing it, so the
spy is the only way to see the document `createTemplate` actually passes.

The script reaches the same store through a small admin-shaped adapter in the test
(`collection().where().get()` and `collection().doc().set()`). Its writes go through the fake's own
`setDoc`, so the fake's "no `undefined` anywhere" check applies to them too.

```
✓ a. … > FORCE_TEMPLATE: the document --apply writes equals createTemplate's, key for key
✓ a. … > buildTemplateDocument gives that same document
✓ a. … > the document carries the chosen equipment type and user, not the file's own values
✓ a. … > also for a template with a description, an undefined optional property and a report block
✓ b. without --apply nothing is written > reports the counts and the report-only line, and the store is unchanged
✓ c. … > one new draft at version 0; no other collection changes
✓ c. … > a second --apply run stops on the name it just wrote
✓ d. it stops, and writes nothing > when a template with the same name exists (draft)
✓ d. it stops, and writes nothing > when a template with the same name exists (active)
✓ d. it stops, and writes nothing > when a template with the same name exists (archived)
✓ d. it stops, and writes nothing > when the equipment type matches no name
✓ d. it stops, and writes nothing > when the only match is an inactive equipment type (the screen does not offer it either)
✓ d. it stops, and writes nothing > when the equipment type matches 2 names
✓ d. it stops, and writes nothing > when the email matches no user
✓ d. it stops, and writes nothing > when the email matches 2 users
✓ d. it stops, and writes nothing > when verifyTemplate has issues
✓ d. it stops, and writes nothing > when the template has no name
✓ arguments and loading the template file > parses the documented command line; --apply is off unless given
✓ arguments and loading the template file > names every missing option
✓ arguments and loading the template file > loads FORCE_TEMPLATE from the 49I fixture file
✓ arguments and loading the template file > a missing export is an error that lists what the file exports
 Test Files  1 passed (1)
      Tests  21 passed (21)
```

How each part is checked:
- **(a) Same document.** I call `createTemplate` with what the screen passes: the template minus
  `id`/`status`/`version`/`createdAt`/`updatedAt`, plus `equipmentTypeId` and the uid as
  `createdBy`/`updatedBy`. Then:
  - the sorted key lists are equal;
  - every key except the two timestamps is `toStrictEqual`;
  - the service's `createdAt`/`updatedAt` are the fake's sentinel `{ __serverTimestamp: true }`;
  - the script's are admin `FieldValue`s for which `isEqual(FieldValue.serverTimestamp())` is true.
  
  This needed **no change** to `recorderTemplateService.ts` (the hash is unchanged).
- **(b) Report only.** The whole store is serialised before and after and is byte-identical, and the
  script made no writes.
- **(c) One write.** Exactly one write, to `recorderTemplates`, with the returned id. The only new
  store path is that document. Every existing entry is the same object as before. There are no
  `recorderTemplateVersions/` or `recorderTemplateActiveLocks/` paths.
- **(d) Stops.** Each case is run both without and with `--apply`. Each must end with
  `STOPPED - nothing written.`, make no writes, and leave the store unchanged.

**Proof that (a) can fail.** I made two temporary edits to my own new script, then restored it.
After the restore the SHA-256 is identical to before.
- Adding an extra field to the document turned 3 of the (a) tests red.
- Dropping the `description` rule turned the description case red.

## Command line (local, no Firestore)

I ran the guide's own line in Windows PowerShell, with `GOOGLE_APPLICATION_CREDENTIALS` empty:
- **`npm run import:template -- …`** → `Missing --file, --export, --equipment-type, --by.` (see
  error 1 below).
- **`npm.cmd run import:template -- …`, export `NOPE`** → `'…forceIso7500Template.ts' has no template
  export named 'NOPE'. Exports found: FORCE_COLUMNS, …, FORCE_TEMPLATE.` So tsx loads the fixture.
- **`npm.cmd run import:template -- …`, the real line** → the script echoed
  `--equipment-type  'Universal Testing Machine'` (one argument, even though npm's own echo shows it
  unquoted). Then: `GOOGLE_APPLICATION_CREDENTIALS is not set. … STOPPED - nothing written.`
- **The same with `--apply`** → the same stop.

## What in the prompt proved wrong

1. **The guide's command does not work in your PowerShell.**
   - `Get-Command npm` resolves to `C:\Program Files\nodejs\npm.ps1`. Windows PowerShell drops the
     `--` when it calls a `.ps1`.
   - npm then keeps `--file`, `--export`, `--equipment-type`, `--by` (and `--apply`) as **its own**
     options and passes only the bare values on. I verified this: the echoed command was
     `tsx scripts/importRecorderTemplate.ts src/…/forceIso7500Template.ts NOPE Universal Testing Machine owner@lab.test`.
   - It fails safely, because the script stops on the missing options. But the prompt's line can
     never get past that.
   - **What I did:** the guide uses `npm.cmd run import:template -- …`, which I tested and which
     passes every option intact. The script's "Missing …" message and its usage line both say to type
     `npm.cmd`. This changes no app code, and the prompt's `package.json` line is unchanged.
2. **"`npx tsc --noEmit` covers `src/`, so the test goes under `src/` and imports the script"** is
   only half true.
   - `tsconfig.json` **excludes** `src/**/__tests__/**/*` and `*.test.ts`. So `tsc` never reads the
     test, and therefore never reads the script. "tsc 0 errors" says nothing about either file.
   - **What I did:** with no config change, I type-checked both files explicitly with the project's
     compiler settings:
     `npx tsc --noEmit --strict --skipLibCheck --target ES2022 --module ESNext --moduleResolution bundler --types node,vite/client --lib ES2022,DOM,DOM.Iterable --jsx react-jsx --isolatedModules scripts/importRecorderTemplate.ts src/services/__tests__/phase49i2ImportTemplate.test.ts`
     It exits 0.
   - A probe file with a deliberate type error was rejected by the same flags, so the check is real.
   - `main()` passes `getFirestore()` straight to `importTemplate`, so it compiling proves the real
     admin Firestore fits the script's database interface.
   - The vitest part of the statement is true: `vite.config.ts` includes only
     `src/**/*.{test,spec}.{ts,tsx}`, with `environment: 'node'`.
3. **Minor.** `templateToDocument` is at :177-225 (not :226). `createTemplate` is :311-339 including
   its doc comment. `.gitignore:49` (`*service-account*.json`), `stripUndefinedDeep` at :162, the
   migrate-script pattern and `reportEquipmentTypeNames.ts:3-4` are all as stated.

## Choices you should know about

- **Inactive equipment types do not count.** A config with the exact name but `isActive: false` is
  listed in the stop message. The New template dialog cannot pick one either.
- **The email must match exactly** (`where('email', '==', …)`), as the prompt says. If 0 users
  match, the guide suggests trying it in lower case. Firebase sign-in emails are usually stored that
  way, but I did not check your data.
- **Firebase Console and Google Cloud Console names in the guide are not verified.** Project settings
  → Service accounts → Generate new private key, and IAM & Admin → Service accounts → Keys, are the
  prompt's names. I could not look at those screens (no browser in this phase). The LIMS names were
  read from code: Settings → **Recorder Templates** card, the **draft** badge, the equipment-type line
  under the name, **Edit**, **Delete** (drafts only), **Verify**, and
  "No issues found — this template is publishable."
- **If you already typed "Force ISO 7500-1" by hand** (49I guide), the script stops on the name. The
  guide explains how to keep that draft, or **Delete** it from the list and import.
- **One `--apply` per name.** A second run stops on the name it just created (tested).

## Owner checks (from the prompt)

1. Follow `docs/PHASE_49I2_GUIDE_IMPORT_TEMPLATE.md`, using **`npm.cmd`**. The report run must end
   with "Report only - nothing written." and show the counts 1 / 39 / 6 / 7 / 16 / 9 / 2 / 3.
2. The `--apply` run prints `Written: recorderTemplates/<id> (draft). Not published.`
3. In LIMS, open Settings → Recorder Templates. "Force ISO 7500-1" should show as **draft** under
   **Universal Testing Machine**.
4. Press **Edit**, then **Verify**: it should be green. Do the Test Data check from
   `docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md` step 10. **Do not Publish.**
