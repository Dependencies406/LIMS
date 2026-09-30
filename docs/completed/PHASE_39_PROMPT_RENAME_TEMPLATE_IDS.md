# Phase 39 — Rename a template ID without breaking formulas

## Model and effort

**Claude Opus 5 · Effort: Max** (the reasoning-effort setting — not ultracode; do not fan this phase out across parallel agents)

The hard part is not the UI. It is that a formula variable name is a *token*,
not a substring: `READ_RES` occurs inside `READ_RESULT`, and a find-and-replace
rename silently corrupts every template that has both. The rewrite must go
through the project's own lexer and must preserve the author's original text
character-for-character apart from the identifiers it deliberately changes.
Getting this subtly wrong produces formulas that still parse and still compute —
just wrongly — on a system that issues calibration certificates. That is a silent
failure mode, which is why this is Max rather than High.

**Stop the session and report, rather than working around, if any of these turn
out to be true:**

- `tokenize()` does not expose enough position information to splice a rename
  back into the original source text (see §"The one real subtlety" below).
- A formula variable name can be constructed dynamically anywhere, so that the
  set of references cannot be determined statically.
- Renaming would require touching `calibrationRecordService.ts` or any saved
  record. It must not. If it appears to, the design is wrong — say so.

## Context for a fresh session

Governing documents: `docs/adr/ADR-001-expression-interpreter.md` (the formula
language), `docs/adr/ADR-005-record-lifecycle.md` (version pinning and
revisions), `docs/adr/ADR-017-report-blocks.md` (report blocks),
`docs/adr/ADR-018-recorder-template-validation.md` (Verify). Previous phase:
`docs/PHASE_38_RESULT.md`.

### Verified facts

Every line below was read from the file named. Anchors are `file:line`.

**A formula variable name is built from two IDs.**

- `src/types/index.ts:598-600` — `RecordColumn.id`, commented "Formula variable
  part B; `/^[A-Z][A-Z0-9]*$/`".
- `src/types/index.ts:886-892` — `RecordSection.id`, "Formula variable part A".
- The joined key is `${sectionId}_${columnId}`, built identically in at least
  `src/services/recorderTemplateValidation.ts:46`,
  `src/services/formulaVariableList.ts:83`,
  `src/services/recordingGridDocument.ts:71`,
  `src/pages/RecordEntryPage.tsx:327`.
- `src/types/index.ts:895-903` — `SummaryField.id`, referenced as `SUMMARY_<id>`.
- `src/services/recorderTemplateValidation.ts:275` — a report block column's name
  is `${block.id}_${column.id}`.

**Where a name can be referenced inside a template.**

- `src/types/index.ts:667` — `RecordColumn.expression` (type `formula` only).
- `src/types/index.ts:902` — `SummaryField.expression`.
- `src/types/index.ts:932` — `ReportBlockColumn.expression`.
- `src/types/index.ts:660` — `RecordColumn.unitSourceColumn`, holding a
  `${sectionId}_${columnId}` key — a reference that is NOT a formula and will be
  missed by anything that only walks expressions.
- `src/types/index.ts:590-596` — `CustomFunction.expression` is evaluated with
  "params only". A column name cannot appear in one. **Out of scope; do not
  rewrite custom functions.** Verify this claim before relying on it.

**Where a name is referenced outside the template.**

- `src/modules/pdf-template-builder/types.ts:375-380` — a record-table element
  holds `columns?: string[]`, an ordered list of `${sectionId}_${columnId}` keys.
- `src/modules/pdf-template-builder/types.ts:371` — the same element holds
  `sections?: string[]`, a list of section IDs.
- `src/modules/pdf-template-builder/types.ts:445-468` — `PdfTemplate` has **no**
  `equipmentTypeId` and no link back to a recorder template. Layouts are found
  only by scanning: `pdfTemplateService.getAllTemplates()`
  (`src/services/pdfTemplateService.ts:246`), written back with
  `updateTemplate()` (`:166`).
- Consequence, and the reason the owner decided layouts are opt-in per layout:
  one layout may serve more than one equipment type, so updating it for this
  template can break it for another.

**Saved records are already protected — do not add protection.**

- `src/types/index.ts:1046-1053` — `RecorderTemplateVersion` is "an immutable
  published snapshot… Records pin to `(templateId, version)`, never to the
  mutable template document".
- `src/services/recorderTemplateService.ts:379,405-437` — `publishTemplate()`
  increments the version and writes the snapshot.
- `src/services/calibrationRecordService.ts:1104-1108` — a revision inherits
  `templateVersion: original.templateVersion`. The comment at `:1040-1049`
  states why: re-resolving "would silently recompute untouched readings with
  different maths", and a wrong formula calls for a fresh calibration, not a
  revision. **The owner has confirmed ADR-005 stands. Do not change this.**
- `src/types/index.ts:1061` — `RecordRow` keys are `${sectionId}_${columnId}`.
  This is exactly why no saved record may be rewritten: those keys belong to the
  pinned version that produced them.

**What the builder does today — the problem this phase exists to fix.**

Every ID is a free-text input that rewrites the ID on each keystroke, uppercased:

- `src/pages/RecorderTemplateBuilderPage.tsx:1178` — section ID.
- `src/pages/RecorderTemplateBuilderPage.tsx:1258-1261` — column ID.
- `src/pages/RecorderTemplateBuilderPage.tsx:1615` — report block ID.
- `src/pages/RecorderTemplateBuilderPage.tsx:1683-1684` — block column ID.
- `src/pages/RecorderTemplateBuilderPage.tsx:1941` — summary field ID.

So renaming `UUCRES` to `RES` today passes through `R`, `RE`, `RES` — and at no
point does anything follow the change. Every formula referencing `READ_UUCRES`
becomes an unknown-variable error, discovered only when the author runs Verify,
and the author is left to repair each one by hand.

### The one real subtlety

`src/modules/recorder/formula/index.ts` exports `tokenize` and `Token`.
`src/modules/recorder/formula/lexer.ts:20-38` — a `Token` has `type`
(`'identifier'` among others), `value`, and `position`.
`src/modules/recorder/formula/ast.ts:13-18` — `Position` is `{ line, column }`,
both 1-based. **There is no absolute character offset.** A rename therefore has
to map line/column back into the source string itself.

Rebuilding the expression by concatenating tokens is NOT acceptable: it would
discard the author's spacing and layout. The stored expression must come back
byte-identical except for the renamed identifiers.

String tokens are `type: 'string'`, so a name appearing inside a quoted string
is not an identifier and must be left alone. Confirm this rather than assume it.

## Prompt

```
Read first:
  - CLAUDE.md — hard rules, especially RULE 1 (never assert what you have not verified)
  - docs/PHASE_39_PROMPT_RENAME_TEMPLATE_IDS.md — this file, including its
    verified-facts section with file:line anchors. Do not re-survey what it maps.
  - src/modules/recorder/formula/lexer.ts — the tokenizer you must rewrite through
  - src/modules/recorder/formula/ast.ts (lines 13-18 only) — Position
  - src/types/index.ts lines 590-700, 880-935, 1000-1065 — the template and
    record types named in this prompt
  - src/services/recorderTemplateValidation.ts — how names are built and verified
  - src/modules/pdf-template-builder/types.ts lines 360-400, 445-470 — the
    record-table element and PdfTemplate
  - src/services/pdfTemplateService.ts — getAllTemplates, updateTemplate
  - src/pages/RecorderTemplateBuilderPage.tsx — the five ID inputs listed above

## MANDATORY PRE-WORK (CLAUDE.md RULE 3/4/8)
    git branch
    git worktree list
    git status
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
      Select-Object ProcessId, CommandLine | Format-List
Report each FULL path. Confirm nothing runs from LIMS-New-Backup (nested INSIDE
the project). Expected branch: feature/trace-ui

Note: the working tree is expected to be dirty — firestore.rules is modified and
two Phase 38 documents are untracked, deliberately uncommitted by the owner.
Report what you find, leave it alone, and do not git add, commit, stash or push
anything at any point in this phase.

## Task 1 — the rename engine (THE GATE — nothing else starts until this passes)

Create src/services/templateIdRename.ts, pure logic: no React, no Firestore, no
imports from any page or component.

It must expose a function that, given one expression string, an old identifier
and a new identifier, returns the expression with every OCCURRENCE OF THAT
IDENTIFIER AS A WHOLE TOKEN replaced, and everything else — spacing, line
breaks, parentheses, numbers, strings, comments if the grammar has them — byte
identical.

Implement it by tokenizing with tokenize() from src/modules/recorder/formula and
splicing the source text at the identifier tokens' positions. Do NOT use
String.prototype.replace or a regular expression on the expression text. Do NOT
reconstruct the expression from tokens.

Create src/services/__tests__/templateIdRename.test.ts. It MUST live under src/
— npm test does not run tests outside src/ (docs: test scope). It must prove at
minimum:
  - READ_UUCRES -> READ_RES inside a realistic multi-term expression
  - a template containing BOTH READ_RES and READ_RESULT: renaming READ_RES
    leaves READ_RESULT untouched. This is the test that matters most.
  - the reverse: renaming READ_RESULT does not touch READ_RES
  - an identifier inside a quoted string is NOT renamed
  - an expression with no occurrence comes back byte-identical (===, not trimmed)
  - spacing and line breaks around a renamed identifier are preserved exactly
  - an expression that does not parse is handled without throwing, and reports
    that it could not be rewritten — a broken draft formula must not block a
    rename or be silently mangled

Run this test file and paste the output. STOP HERE if any of it fails. Do not
start Task 2 until every case above is green.

## Task 2 — find every reference

Extend src/services/templateIdRename.ts with pure functions that, given a
RecorderTemplate and a rename (which kind of ID, its old value, its new value),
return a structured list of every place that will change:

  - column expressions (RecordColumn.expression, type 'formula')
  - summary field expressions (SummaryField.expression)
  - report block column expressions (ReportBlockColumn.expression)
  - unitSourceColumn values holding the affected ${sectionId}_${columnId} key
  - the ID field itself, and — when a SECTION is renamed — every column key in
    that section that changes as a consequence

Each entry must carry enough to show the owner: where it is (section/column/
field label), the text before, and the text after.

Separately, a function that takes the list of affected keys and an array of
PdfTemplate documents and returns which layouts reference them, and in which
element — reading only. It must handle both the `columns` list and the
`sections` list.

Extend the test file to cover: a section rename changing several columns at
once; a summary field rename; a report block column rename; a unitSourceColumn
reference; and a template where nothing references the renamed ID (empty list,
no error).

Report the test count before and after.

## Task 3 — the Rename control

In src/pages/RecorderTemplateBuilderPage.tsx, for each of the five ID inputs
(lines 1178, 1258-1261, 1615, 1683-1684, 1941 as of this writing — verify before
editing):

  - The input becomes read-only once the ID has a value, with a Rename button
    beside it. Typing a fresh ID on a newly added column/section/field, before
    anything can refer to it, must still work as it does today.
  - Rename opens a dialog: the current name, a field for the new one, and the
    preview from Task 2 — every formula that will change, shown before and
    after, plus the affected certificate layouts each with its own tick box,
    UNTICKED by default.
  - The dialog validates the new ID against the existing rule /^[A-Z][A-Z0-9]*$/
    and refuses a name already used by another column in the same section (or
    another section/summary field/block, as applicable), explaining why.
  - Cancel changes nothing at all.

Follow the page's existing dialog and styling conventions; do not introduce a
new UI pattern or a component library.

## Task 4 — apply

Confirming the dialog applies the rename to the template draft in one step: the
ID itself and every reference from Task 2, plus only those certificate layouts
the owner ticked, written via pdfTemplateService.updateTemplate.

Requirements:
  - The draft is updated in memory exactly as any other edit is; saving remains
    the author's existing Save action. Do not add a new template write path.
  - Do NOT touch any CalibrationRecord, and do NOT touch any published
    RecorderTemplateVersion snapshot. Existing records keep the pinned version
    that produced them. If you find yourself needing to write either, stop.
  - If a ticked certificate layout fails to write, say which one failed and
    leave the rest of the rename applied — do not silently swallow it.
  - After applying, the template's own Verify must report no new issues.

## Task 5 — Report

Write docs/PHASE_39_RESULT.md containing:
  - the pre-work output, verbatim
  - the Task 1 gate output, verbatim, with the READ_RES / READ_RESULT case
    called out explicitly
  - test counts before and after, per file, and the total (the Phase 37 baseline
    was 86 files / 1756 tests — verify it rather than trusting it)
  - npx tsc --noEmit output
  - every file touched, with why
  - which of this prompt's stated facts turned out to be wrong, if any
  - what a reader should NOT conclude from the evidence gathered

Also write docs/adr/ADR-020-template-id-rename.md recording the decisions this
phase implements: renaming is an explicit reviewed action rather than free
typing; saved records are never rewritten because they pin to a published
version; certificate layouts are opt-in per layout because a layout may serve
more than one equipment type; ADR-005's revision behaviour is unchanged and was
reaffirmed by the owner on 2026-09-08. Follow the house format of the existing
ADRs in docs/adr/.

## Constraints
  - Touch ONLY these files: src/services/templateIdRename.ts (new),
    src/services/__tests__/templateIdRename.test.ts (new),
    src/pages/RecorderTemplateBuilderPage.tsx, docs/PHASE_39_RESULT.md (new),
    docs/adr/ADR-020-template-id-rename.md (new). Anything else, stop and ask.
  - Do NOT modify existing tests. If you think you must, stop and explain.
  - Do NOT add dependencies.
  - Do NOT modify src/services/calibrationRecordService.ts,
    src/services/recorderTemplateService.ts, firestore.rules, or anything under
    src/modules/recorder/formula/ — the lexer is used, not changed.
  - Do NOT rename anything inside CustomFunction expressions.
  - Do NOT use string or regex replacement on formula text anywhere.
  - Do NOT git add, commit, stash or push. The owner commits.
  - If a stated fact in this prompt turns out to be wrong, STOP and report it.
    Assume this prompt contains an error and find it.
```

## Done when

On a recorder template where `READ_UUCRES` is used by a column formula, a
summary formula, a report block formula and a unit "same as" link, and is
printed by one certificate layout:

1. The column ID box is read-only, with a Rename button next to it.
2. Pressing Rename, typing `RES` and reading the preview shows those five
   places — the four formula/unit references, and the certificate layout with
   an unticked box — and nothing else.
3. Pressing Cancel leaves every formula exactly as it was.
4. Pressing Rename again, ticking the layout and confirming, updates all of
   them; Verify then reports no unknown-variable errors.
5. Opening a calibration record that was recorded before the rename shows the
   same numbers it always did.

The owner can check all five on screen without reading any code.
