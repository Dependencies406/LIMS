# Phase 95A — RESULT: Form code / revision per Recorder Template

Date: 2026-12-08 · Model: Claude Opus 5.5 · Prompt: `docs/PHASE_95A_PROMPT_FORM_CODE.md`

**Outcome:** built. New tests green, whole suite 344 files / 6288 tests / 0 failed, tsc exit 0, build exit 0.
Not committed, not deployed, no real template written.

## Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            -> * feature/trace-ui   (others: claude/phase-75-email-code-login-5aad3b, feature/analysis-module,
                          feature/calculation-trace, feature/ci-test-gate, feature/data-recorder, master,
                          recovery-before-20251128-113145, recovery/20251128-115142)
git rev-parse --short HEAD -> 53b74df
git worktree list     -> C:/Users/seela/Desktop/LIMS-New                                                     53b74df [feature/trace-ui]
                         C:/Users/seela/Desktop/LIMS-New/.claude/worktrees/phase-75-email-code-login-5aad3b  0a77e73 (detached HEAD)
git status            -> untracked only: docs/PHASE_95A_PROMPT_FORM_CODE.md, docs/PHASE_95_STATUS.md
node processes        -> 12092  "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
                         15576  "node" "C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\\..\vite\bin\vite.js"
netstat :5173         -> TCP [::1]:5173 LISTENING 15576
```

The dev server (PID 15576) runs vite from `C:\Users\seela\Desktop\LIMS-New\node_modules`, the folder edited here.
Nothing runs from LIMS-New-Backup. The phase-75 worktree is the known leftover (not touched).

## Baseline

`$since` = LastWriteTime of `docs/completed/PHASE_94_RESULT.md` = 12/08/2026 09:26:24.
The change list (`git ls-files -m -o --exclude-standard -- . ":(exclude)docs"`, newer than `$since`) was **empty**
(count=0), and HEAD = 53b74df. Suite not run at the start: baseline carried as **343 files / 6274 tests, 0 failed,
tsc exit 0** (Phase 94 RESULT).

## Prompt facts that were wrong (reported, owner ruled "Proceed")

Before any edit I stopped on these and asked; the owner chose **Proceed** (only the line numbers are off):

1. `updateTemplate`: `description` is at `recorderTemplateService.ts:459`, not :458 (:458 is `name`). The new lines
   were placed directly after the `description` line, as the prompt intends.
2. `TOP_RULES` runs `templateImpact.ts:353-384`, not :353-383 (`updatedBy: IGNORED` at :383, `};` at :384).

Minor, not a stop: "Phase 88C2 fields at :479-481" — :479 is their comment, the two fields are :480-481.
Every other anchor matched: types :1190 / :1193; service :123, :128, :162-164, :209, :259-261, :391, :502, :539;
Builder :98-104, :633-659, :925-941, :2383-2387, the hint class at :2392. `firestore.rules:315-319` was not read
(the prompt said not to read other files; no rules change was needed by any step), so it is not verified here.

## Tasks (line numbers are in the edited files)

### Task 1 — type · `src/types/index.ts:1194-1200`
`formCode?: string;` (:1199) and `formRevision?: string;` (:1200) directly after `description?: string;` (:1193),
with a doc comment (:1194-1198): printed in the Excel Recorder header (95B); absent and '' mean not set; never
normalised.

### Task 2 — service · `src/services/recorderTemplateService.ts`
- :123-129 new helper `setText(value)`: returns the trimmed string when it is a string with non-empty trim(),
  else `undefined`. One rule for every path.
- a. `documentToTemplate` :172-174: spreads `formCode` / `formRevision` only when `setText` gives a value (same
  pattern as the Phase 88C2 lines just above).
- b. `templateToDocument` :273-278: writes each only when set, after the `description` block. `createTemplate`
  and `publishTemplate` (snapshot) use this, so create and the version snapshot follow.
- c. `updateTemplate` :477-480 (after `description` at :476): when `updates.formCode !== undefined` writes
  `updates.formCode.trim()`; the same for `formRevision`. A cleared Builder box stores '' on the live template;
  a read treats it as not set, and the next snapshot leaves it out.
No other function of the file was changed.

### Task 3 — template impact · `src/services/templateVerification/templateImpact.ts:356-358`
After `description` (:355): a comment (:356), `formCode: leaf(COSMETIC, 'form code')` (:357),
`formRevision: leaf(COSMETIC, 'form revision')` (:358).

Confirmed by reading `diffFields` (:455-485): for a leaf it compares `own(before, field)` with `own(after, field)`
by `deepEqual`; an absent key gives `undefined`, so absent vs present is one change at the top-level path with the
leaf's verdict. Proved by the tests below (all green):
- `6. templateImpact: … > formCode: changed`, `> formCode: added from absent`, `> formCode: removed to absent`
  → each `{ impact: 'cosmetic', changes: [['formCode', 'cosmetic', 'form code']] }`
- `> formRevision: changed`, `> formRevision: added from absent`, `> formRevision: removed to absent`
  → each `{ impact: 'cosmetic', changes: [['formRevision', 'cosmetic', 'form revision']] }`
- `> no change: impact none` → `{ impact: 'none', changes: [] }`

### Task 4 — Builder · `src/pages/RecorderTemplateBuilderPage.tsx`
- a. :103 `'formCode' | 'formRevision'` added to the `EditableTemplate` pick.
- b. :659-662 the load sets `formCode: tpl.formCode, formRevision: tpl.formRevision` (no normalising).
- c. :2392-2403 after the Description block (:2387-2391 now): two text inputs "Form code" and "Revision",
  `value={draft.formCode || ''}` / `value={draft.formRevision || ''}`, `disabled={readOnly}`, onChange sets the
  draft; the grey hint `text-[10px] text-gray-400` under them (inside the Revision cell, the last of the two):
  "Optional. Printed in the Excel Recorder header. Publish to apply it to new records."
- `handleSave` not edited.

### Task 5 — new test file · `src/services/__tests__/phase95aTemplateFormCode.test.ts` (14 tests)
Setup as `phase88c2TemplateFields.test.ts` (fake Firestore, `FORCE_TEMPLATE` fixture with an equipment type).
1. create with '  FM-CAL-07 ' / ' Rev.03  ' → stored and read trimmed.
2. create from the Force fixture (which has neither key) → no key stored, none read.
   Extra: blank-only values at create ('   ', '') → no key.
3. Builder-style save (BUILDER_KEYS now with the two) sets, changes, clears ('' and '   ') → after the clear
   `getTemplateById` has no key; the live document holds '' (Task 2c, asserted).
4. Builder-style save of a template that never had them (draft keys undefined) → no key; stored key set unchanged.
5. publish → v1 snapshot (store and `getVersion`) carries 'FM-CAL-07' / 'Rev.03'; clear + second publish → v2
   snapshot has no key (store and `getVersion`); v1 snapshot deep-equal to its copy taken before.
   Extra: a template without them publishes a snapshot without them.
6. diffTemplates as listed under Task 3.

Run alone with the 88C2 file: 2 files / 31 tests passed.

## Task 6 — final checks

| Check | Result | Exit |
|---|---|---|
| `npx vitest run --reporter=dot` | **344 files passed, 6288 tests passed, 0 failed** (= 6274 + 14 new) | 0 |
| `npx tsc --noEmit` | no output | 0 |
| `npm run build` | `✓ built in 28.87s` (usual >500 kB chunk warning only) | 0 |

## End state

```
git status --short
 M src/pages/RecorderTemplateBuilderPage.tsx
 M src/services/recorderTemplateService.ts
 M src/services/templateVerification/templateImpact.ts
 M src/types/index.ts
?? docs/PHASE_95A_PROMPT_FORM_CODE.md
?? docs/PHASE_95_STATUS.md
?? src/services/__tests__/phase95aTemplateFormCode.test.ts
(+ this file, docs/PHASE_95A_RESULT.md)
```

MD5 (before writing this RESULT):

```
5f0866b3d7ddde2f43c3cb9b2eb5ceb5  src/types/index.ts
5d641be7c0944a4545ae3ae1bda96514  src/services/recorderTemplateService.ts
538be1066f9d61c4b00fe485e5f35297  src/services/templateVerification/templateImpact.ts
25114e00d7db8f481d643d97ca68a82b  src/pages/RecorderTemplateBuilderPage.tsx
7581bdc77545252aff872d5299ebcef3  src/services/__tests__/phase95aTemplateFormCode.test.ts
```

Line endings: `src/types/index.ts` and `src/services/recorderTemplateService.ts` are CRLF on disk on every line
(the edit kept the file's existing endings; git warns it will store LF, as for any CRLF file). `git diff` shows
only the hunks above, not whole-file changes. The other three files are LF.

Only the six named files were touched. No existing test was changed. No rules, scripts, fixtures, validation,
PDF / certificate / record code changed. No effective-date field, no revision format check.

## Not done here (by design)
- Planner Chrome check (Builder shows "Form code" and "Revision" after Description) — not run in this session.
- Owner check (type, Save, reload, values still there) — a write, left to the owner.
