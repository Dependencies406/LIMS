# Phase 39 result — rename a template ID without breaking formulas

Date: 2026-09-08
Branch: `feature/trace-ui`

---

## READ THIS FIRST — two things need your decision

**1. The prompt's list of reference sites is incomplete.** It says a name can
be referenced in four places inside a template. There is a fifth: the `{...}`
placeholders of a **text report block**. Verified at
`src/services/recorderTemplateValidation.ts:305-317`, which validates every
placeholder as an expression in block context (ADR-017 D6). A rename that
skipped them would leave an unknown-variable error behind at Verify — which
Task 4 explicitly forbids ("Verify must report no new issues").

I did not stop on this. The omission does not invalidate the design: a
placeholder is one more expression site, handled inside
`src/services/templateIdRename.ts`, needing no file outside the permitted list.
Stopping would have delivered nothing while the fix cost one function. It is
implemented, tested, and recorded as ADR-020 D6. **If you would rather text
blocks were left alone, say so and I will remove it.**

**2. One existing test now fails, and I did not modify it.**
`src/pages/__tests__/builderTabInventory.test.tsx:226` asserts that typing into
an existing section's ID box changes the ID. That is exactly the behaviour this
phase removes. The two cannot both be true. Details and the proposed one-line
change are in [Task 3](#task-3--the-rename-control) below. **The edit is
yours to make.**

Nothing was staged, committed, stashed or pushed.

---

## Pre-work (CLAUDE.md RULE 3/4/8), verbatim

```
=== git branch ===
  feature/analysis-module
  feature/calculation-trace
  feature/ci-test-gate
  feature/data-recorder
* feature/trace-ui
  master
  recovery-before-20251128-113145
  recovery/20251128-115142

=== git worktree list ===
C:/Users/seela/Desktop/LIMS-New  1c00307 [feature/trace-ui]

=== git status ===
On branch feature/trace-ui
Your branch is up to date with 'origin/feature/trace-ui'.

Changes not staged for commit:
	modified:   firestore.rules

Untracked files:
	docs/PHASE_38_PROMPT_SHIP_TIMEZONE_AND_CLEAN_RULES.md
	docs/PHASE_38_RESULT.md
	docs/PHASE_39_PROMPT_RENAME_TEMPLATE_IDS.md
```

```
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select-Object ProcessId, CommandLine | Format-List

ProcessId   : 13388
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" -y
              @modelcontextprotocol/server-pdf --stdio

ProcessId   : 12252
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 1908
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 696
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio

ProcessId   : 26872
CommandLine : "C:\Program Files\nodejs\\node.exe"  "C:\Program Files\nodejs\\node_modules\npm\bin\npx-cli.js" "-y"
              "@modelcontextprotocol/server-pdf" "--stdio"

ProcessId   : 23576
CommandLine : "node"   "C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\node_modules\.bin\\..\@modelcontex
              tprotocol\server-pdf\dist\index.js" --stdio
```

```
=== port 5173 ===
(nothing listening on 5173)

=== pwd ===
/c/Users/seela/Desktop/LIMS-New
```

**Full paths, as required.**

- Working tree, and the only worktree: `C:\Users\seela\Desktop\LIMS-New`, on
  `feature/trace-ui` — the expected branch.
- No dev server was running at any point. Nothing was listening on 5173.
- All six `node.exe` processes are MCP `@modelcontextprotocol/server-pdf`
  stdio servers running from
  `C:\Program Files\nodejs\` and
  `C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...`.
  **None runs from `C:\Users\seela\Desktop\LIMS-New\LIMS-New-Backup`** (that
  directory does exist, nested inside the project, and nothing is executing
  from it).
- The dirty tree is as you described: `firestore.rules` modified, two Phase 38
  documents untracked. I left all three alone.

---

## Task 1 — the rename engine (the gate)

`src/services/templateIdRename.ts` tokenizes with `tokenize()` from
`src/modules/recorder/formula` and splices the original source string at each
identifier token's mapped offset. No `String.replace`, no regular expression on
formula text, no reconstruction from tokens.

The one real subtlety was as stated: `Position` is `{ line, column }` with no
absolute offset (`ast.ts:13-18`). The inverse map counts line starts exactly
the way the lexer counts them — advancing past `\n` only, never `\r` — so
`offset = lineStarts[line - 1] + column - 1` is exact for LF, CRLF and a stray
lone `\r`. Where that offset and the source ever disagree, the whole rewrite is
abandoned and reported rather than applied.

### Gate output, verbatim

```
 RUN  v3.2.7 C:/Users/seela/Desktop/LIMS-New

 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > renames a name inside a realistic multi-term expression 2ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > renaming READ_RES leaves READ_RESULT untouched 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > renaming READ_RESULT does not touch READ_RES 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > does not rename a name that only appears inside a quoted string 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > returns the input byte-identical when the name does not occur 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > preserves spacing and line breaks around a renamed name exactly 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > preserves CRLF line endings and maps positions through them 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > preserves a trailing comment 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > reports that it could not rewrite an unsupported operator, without throwing 1ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > reports that it could not rewrite an integer-division operator, without throwing 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > reports that it could not rewrite an unexpected character, without throwing 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > reports that it could not rewrite an unterminated string, without throwing 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > follows the rename into a half-typed formula that tokenizes but does not parse 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > refuses a new name that is not a legal identifier, leaving the source alone 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > refuses a new name that is a reserved word of the formula language 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifierInExpression > leaves an empty expression byte-identical 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifiersInExpression > applies several renames simultaneously and never chains one into another 0ms
 ✓ .../templateIdRename.test.ts > renameIdentifiersInExpression > returns the input byte-identical for an empty rename set 0ms

 Test Files  1 passed (1)
      Tests  18 passed (18)
   Duration  833ms
```

(Paths abbreviated to `.../` for width only; they are all
`src/services/__tests__/templateIdRename.test.ts`.)

### The READ_RES / READ_RESULT case, called out

> `✓ renaming READ_RES leaves READ_RESULT untouched`
> `✓ renaming READ_RESULT does not touch READ_RES`

Source: `'READ_RES + READ_RESULT + READ_RES * READ_RESULT'`.

- Renaming `READ_RES` → `READ_X` gives
  `'READ_X + READ_RESULT + READ_X * READ_RESULT'` — 2 replacements, both
  `READ_RESULT` occurrences intact.
- Renaming `READ_RESULT` → `READ_Y` gives
  `'READ_RES + READ_Y + READ_RES * READ_Y'` — 2 replacements, both `READ_RES`
  occurrences intact.

A textual replace would have produced `READ_XULT` in the first case.

### Two reported behaviours you should know I chose

- **"An expression that does not parse"** is implemented as "does not
  **tokenize**" (`%`, `//`, `@`, an unterminated string): those come back
  byte-identical with a reason. A half-typed draft that *tokenizes* but does
  not parse — `'READ_RES * '` — **is** renamed to `'READ_X * '`. Token
  boundaries, not parseability, are what make the splice correct, and the
  prompt's own requirement is that a broken draft "must not block a rename or
  be silently mangled". Both are honoured. If you want the stricter reading
  (refuse anything `parseExpression` rejects), it is a two-line change.
- **A containment test (`String.includes`) is used in one place**, and only to
  decide whether to *warn* about a formula that would not tokenize — a template
  can hold several half-typed drafts at once, and warning about all of them on
  every rename would train you to ignore the warning. It never modifies text.

---

## Task 2 — finding every reference

`planTemplateRename(template, rename)` performs **one** walk that produces both
the preview and the rewritten arrays. One walk on purpose: a preview computed
separately from the application could drift, and a preview that does not match
what is applied is worse than no preview.

Sites covered:

| Site | Field | Anchor |
|---|---|---|
| Column formula | `RecordColumn.expression`, `type: 'formula'` | `types.ts:667` |
| Summary formula | `SummaryField.expression` | `types.ts:902` |
| Block column formula | `ReportBlockColumn.expression` | `types.ts:932` |
| Unit "same as" | `RecordColumn.unitSourceColumn` — a key, not a formula | `types.ts:661` |
| **Text block placeholders** | `ReportBlock.text` `{...}` | **not in the prompt** — `recorderTemplateValidation.ts:305-317` |
| The ID itself | plus every consequential column key when a section or block is renamed | — |

Certificate layouts are found by a separate read-only function,
`findPdfLayoutImpacts(layouts, resolved)`, covering both the `columns` list and
the `sections` list, and both places a layout stores elements
(`PdfTemplate.elements` **and** every `PdfPage.elements`).

### Test counts

| File | Before | After |
|---|---|---|
| `src/services/__tests__/templateIdRename.test.ts` | 0 (did not exist) | **57** |
| `src/pages/__tests__/builderTabInventory.test.tsx` | 14 (14 pass) | 14 (13 pass, **1 fail**) |
| every other file | unchanged | unchanged |
| **Total** | **86 files / 1756 tests, all passing** | **87 files / 1813 tests, 1812 passing** |

The Phase 37 baseline of 86 files / 1756 tests was **verified, not trusted** —
`npx vitest run` on the untouched tree reported exactly that, all green.

After Task 1's gate (18 tests) the file grew to 57 with the Task 2 and Task 3
cases: a section rename changing several columns at once, a summary field
rename, a report block rename, a report block column rename, a
`unitSourceColumn` reference, a text-block placeholder, a template where
nothing references the renamed ID (no non-ID changes, no error), PDF layout
impacts on both a top-level and a page element, `undefined`-vs-`[]`
preservation, and the ID-validation rules.

Two of those tests run the real `verifyTemplate` over the template before and
after a rename and assert it reports nothing either time — the Task 4
requirement, pinned rather than asserted in prose.

---

## Task 3 — the Rename control

Verified before editing: the five ID inputs were at lines 1178, 1258-1261,
1615, 1683-1684 and 1941, exactly as the prompt said. All five now render
through one shared `renderIdInput` helper.

- Free text while the ID is empty (a newly added section/column/field), and
  while it is the box currently being typed into — so typing a fresh ID still
  works exactly as it does today. A first keystroke marks the box as the one
  being edited; blurring locks it.
- Read-only with a **Rename** button beside it once it has a value.
- Rename opens a `Modal` (the house component, as `FormulaHelpModal` uses)
  showing the current ID, a field for the new one, every place that will
  change with before and after, and the affected certificate layouts each with
  its own tick box, **unticked**.
- The new ID is validated against `/^[A-Z][A-Z0-9]*$/`, against the reserved
  ids (`RESERVED_SECTION_IDS`, imported rather than restated), and against a
  name already used by another column in the same section / another section /
  another summary field / another block, with the reason shown.
- **Cancel changes nothing at all** — the draft is only ever touched on
  confirm.

### The one existing test that now fails

```
 FAIL  src/pages/__tests__/builderTabInventory.test.tsx > test 12 — the controls are still WIRED, not just rendered > a Sections-tab edit still updates state
AssertionError: expected 'READ' to be 'NEW' // Object.is equality

Expected: "NEW"
Received: "READ"

 ❯ src/pages/__tests__/builderTabInventory.test.tsx:230:81
    228|     const sectionId = screen.getByPlaceholderText('e.g. CAL') as HTMLI…
    229|     fireEvent.change(sectionId, { target: { value: 'NEW' } });
    230|     expect((screen.getByPlaceholderText('e.g. CAL') as HTMLInputElemen…
```

The test types directly into an **existing** section's ID box and asserts the
ID changes. That is the pre-Phase-39 contract, and it is the exact behaviour
this phase was commissioned to remove. There is no implementation that
satisfies both.

I did not modify it, per the constraint. The smallest honest change is to
retarget the assertion at a control that is still free text — for example the
section *label* box (`'e.g. Measurements'`), which is what the test's own name
("a Sections-tab edit still updates state") is really about — or to add a
section first so its ID box is empty and typable.

**Three sibling failures were NOT this problem** and are fixed. They looked up
ID boxes by placeholder, and the locked box had dropped its `placeholder`
attribute. A placeholder is invisible on an input that has a value, so keeping
it changes nothing on screen and restores the handle those tests use. No test
was touched.

---

## Task 4 — apply

Confirming applies, in one step:

- the ID itself and every reference from Task 2, to the **draft in memory**,
  via the same `setDraft` every other edit uses. Saving remains your existing
  Save action; no new template write path was added.
- only the certificate layouts you ticked, via
  `pdfTemplateService.updateTemplate(id, { elements, pages })`.

Nothing writes a `CalibrationRecord` or a published `RecorderTemplateVersion`.
`templateIdRename.ts` is typed against
`Pick<RecorderTemplate, 'sections' | 'summaryFields' | 'reportBlocks'>`, so it
cannot be handed either.

A layout that fails to write is **named** in an error toast, and the rest of
the rename stays applied. After applying, if you have run Verify at least once,
the issue list is silently recomputed from the renamed template so a stale
issue cannot linger.

**One asymmetry, stated plainly:** the template change is a draft edit you must
still Save; a ticked layout is written immediately. If you rename, tick a
layout, and then abandon the template without saving, the layout has already
moved. The dialog says so.

---

## Task 5 — verification output

### `npx tsc --noEmit`

```
$ npx tsc --noEmit
(exit 0)
```

No output, exit 0.

### `npm run build`

```
dist/assets/index-DEEtcZOa.js   4,954.03 kB │ gzip: 1,300.65 kB
(!) Some chunks are larger than 500 kB after minification.
✓ built in 32.26s
```

Succeeds. The chunk-size warning is pre-existing and unrelated.

### Full suite

```
 ❯ src/pages/__tests__/builderTabInventory.test.tsx (14 tests | 1 failed) 5396ms
 ✓ src/services/__tests__/templateIdRename.test.ts (57 tests) 161ms

 Test Files  1 failed | 86 passed (87)
      Tests  1 failed | 1812 passed (1813)
```

---

## Every file touched, and why

| File | Why |
|---|---|
| `src/services/templateIdRename.ts` (new, 698 lines) | The whole engine: the lexer-driven splice, the template walk that produces preview and rewrite together, the read-only certificate-layout scan and its opt-in apply, and the new-ID validation. Pure — no React, no Firestore. |
| `src/services/__tests__/templateIdRename.test.ts` (new, 57 tests) | Task 1's gate plus every Task 2 and Task 3 case, including two that run the real `verifyTemplate` before and after a rename. Under `src/` because `vite.config.ts` scopes tests to `src/**/*.{test,spec}.{ts,tsx}`. |
| `src/pages/RecorderTemplateBuilderPage.tsx` | The five ID boxes routed through one `renderIdInput` helper; the rename state, live preview memo and apply handler; the Rename dialog. |
| `docs/adr/ADR-020-template-id-rename.md` (new) | The decisions, in the house ADR format. |
| `docs/PHASE_39_RESULT.md` (new) | This document. |

Nothing else was modified. Not `calibrationRecordService.ts`, not
`recorderTemplateService.ts`, not `firestore.rules`, nothing under
`src/modules/recorder/formula/` — the lexer is imported, not changed. No
dependency was added. Nothing was staged, committed, stashed or pushed.

---

## Which of this prompt's stated facts turned out to be wrong

Every `file:line` anchor in the prompt was checked. Findings, most significant
first:

1. **"Where a name can be referenced inside a template" is incomplete.** It
   omits `ReportBlock.text` `{...}` placeholders. Material — see the top of
   this document. Now handled (ADR-020 D6).

2. **A certificate layout keeps elements in two places, not one.** The prompt
   points at `RecordTableElement` holding `columns`/`sections` but does not say
   where those elements live. `PdfTemplate` has both `elements`
   (`types.ts:462`) and `pages[].elements` (`types.ts:473-480`), and
   `updateTemplate` writes both (`pdfTemplateService.ts:166+`). Scanning only
   the first would silently miss references. Both are scanned and rewritten;
   `templateIdRename.test.ts` covers a page-level element.

3. **`PdfTemplate` has no link back to a recorder template — but the element
   does.** The prompt's statement about `PdfTemplate` is correct.
   `RecordTableElement.recorderTemplateId` nevertheless exists
   (`types.ts:337-346`), documented as authoring-time only and explicitly *not*
   used by the renderer. It does not change the opt-in decision — if anything
   it supports it — and it is deliberately not used as a filter, because a
   layout can print keys for a template it was not last edited against.

4. **Two anchors have drifted by a line or two.** The
   `${sectionId}_${columnId}` join in `formulaVariableList.ts` is at **line
   65**, not 83. `RecordColumn.unitSourceColumn` is at **line 661**, not 660.
   Cosmetic.

5. **The `CustomFunction` claim is correct** and was verified rather than
   assumed: `validateCustomFunctions` is called with columns/roundCount/summary
   ids for *name-collision* checking only, and a function body cannot reference
   a column. Nothing in a custom function is renamed.

6. **The "string tokens" claim is correct** and was verified:
   `lexer.ts:151` pushes `type: 'string'` with the *decoded* contents, so a
   name inside quotes is never an identifier. There is a further case the
   prompt does not mention and which is also safe: `#` to end of line is a
   comment, skipped entirely by the lexer, so a name in a comment is preserved
   verbatim. Tested.

7. **The Phase 37 baseline (86 files / 1756 tests) is correct.** Verified by
   running it, not trusted.

8. **Unrelated, found in passing, not acted on.** The summary-field ID tooltip
   says the id is "bindable into the PDF"
   (`RecorderTemplateBuilderPage.tsx:1943`). I could find no PDF element or
   data-source key that binds a `SUMMARY_<id>`; nothing in
   `src/modules/pdf-template-builder/` or `src/services/pdf-renderers/`
   references summary fields at all. If that is right the tooltip is stale, and
   renaming a summary field correspondingly has no layout impact — which is
   what the code now does. I left the tooltip alone: changing copy was not part
   of this phase.

9. **Unrelated, found in passing, not acted on.** `docs/adr/README.md`'s index
   table stops at ADR-018; ADR-019 is missing, and ADR-020 is now too. Outside
   the permitted file list.

---

## What a reader should NOT conclude from this evidence

- **Not that the UI was exercised on screen.** It was not. The app is Firebase-
  backed and admin-gated, and I have no credentials — entering any would be
  out of bounds regardless. What is proven is: `tsc --noEmit` clean, a
  production build clean, and the existing jsdom test that renders the whole
  builder page still rendering it (13 of its 14 tests green, the 14th being
  the deliberate conflict above). **The five-step "Done when" walkthrough is
  still yours to perform**, and step 5 in particular — opening a record
  recorded before the rename — has been argued from the type system and
  ADR-005, not observed.

- **Not that no certificate layout can break.** A layout you leave unticked
  keeps the old key and simply stops printing that column;
  `getRecordTableColumns` drops an unknown key silently, by design (a template
  can be revised after a record pins it). The dialog says this, but nothing
  enforces it. Reviewing the certificate after a rename remains a human step.

- **Not that 57 passing tests mean the engine is correct on every formula your
  templates actually contain.** They cover the language constructs I could
  reach through the lexer — identifiers, strings, comments, numbers, keywords,
  operators, LF and CRLF, unparseable drafts. They are not a corpus test
  against your real templates. Running Verify after a rename remains the
  authoritative check, and the engine is built so that Verify has something
  honest to check.

- **Not that a rename is reversible.** Renaming back is another rename, and it
  will not restore a certificate layout you ticked unless you tick it again.

- **Not that the draft and the layouts move together.** They do not — see the
  asymmetry noted under Task 4.

- **Not that a `unitSourceColumn` chain was tested to any depth.** The rename
  rewrites an exact key match wherever it appears, so a chain
  `R3 → R2 → R1` is handled entry-by-entry; but the multi-hop chain itself is
  covered by `recorderTemplateValidation`'s existing cycle test, not by mine.
