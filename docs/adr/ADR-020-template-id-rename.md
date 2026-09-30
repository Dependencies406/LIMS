# ADR-020: Renaming a template ID is an explicit, previewed action

Date: 2026-09-08
Status: Accepted

## Context

A formula variable name in a recorder template is built from two authored IDs:
`${sectionId}_${columnId}` for a measurement column, `SUMMARY_<id>` for a
summary field, `${blockId}_${columnId}` for a report block column
(`src/types/index.ts:598,886,895,932`). Those names are typed into formulas by
hand and resolved by name at Verify and at evaluation.

Until this ADR, every one of those IDs was a free-text input that rewrote the
ID on each keystroke, uppercased, with nothing following the change
(`RecorderTemplateBuilderPage.tsx`, the five ID boxes). Renaming `UUCRES` to
`RES` therefore passed through `R`, `RE`, `RES`, and at no point did anything
update the formulas that said `READ_UUCRES`. The author discovered the damage
only by running Verify, and then repaired each formula by hand.

### Why this cannot be a find-and-replace

A formula variable name is a **token**, not a substring. `READ_RES` occurs
inside `READ_RESULT`. A textual replace across a template that contains both
produces formulas that still parse and still compute — just wrongly — on a
system that issues accredited calibration certificates. That is a silent
failure mode, and silent failure is the thing the whole verification apparatus
of ADR-018 exists to prevent.

### Verified state of the code (2026-09-08)

Read directly, not inferred:

| Fact | Where |
|---|---|
| `tokenize()` returns tokens carrying `{ type, value, position }` | `src/modules/recorder/formula/lexer.ts:31-38` |
| `Position` is `{ line, column }`, both 1-based; there is **no** absolute character offset | `src/modules/recorder/formula/ast.ts:13-18` |
| A quoted literal is `type: 'string'` and its `value` is the *decoded* contents, so a name inside quotes is not an identifier | `lexer.ts:151` |
| `#` to end of line is a comment and is skipped entirely by the lexer | `lexer.ts:117-120` |
| `\r` is consumed without advancing `line` or `lineStart`, so column maps back to a raw source offset | `lexer.ts:94-97,73` |
| Text-block `{...}` placeholders are validated as expressions in block context | `src/services/recorderTemplateValidation.ts:305-317`, ADR-017 D6 |
| `unitSourceColumn` holds a bare `${sectionId}_${columnId}` key and is not a formula | `src/types/index.ts:661` |
| A `PdfTemplate` has no `equipmentTypeId` and no link back to a recorder template | `src/modules/pdf-template-builder/types.ts:445-468` |
| A layout holds elements in **two** places: `PdfTemplate.elements` and `PdfPage.elements` | `types.ts:462,473-480` |
| A published `RecorderTemplateVersion` is an immutable snapshot; records pin `(templateId, version)` | `src/types/index.ts:1046-1053` |
| A revision inherits `templateVersion: original.templateVersion` | `src/services/calibrationRecordService.ts:1104-1108` |

## Decisions

### D1 — An ID that has a value is read-only; changing it goes through Rename

Each of the five ID boxes renders as free text only while its ID is still
empty (a newly added section/column/field, which nothing can yet refer to) or
while it is the box currently being typed into. Once it has a value and focus
has left it, the box is read-only with a **Rename** button beside it.

Rationale: the free-text box was not a feature, it was the absence of one. Its
per-keystroke rewrite made a correct rename impossible to express, because
every intermediate prefix was itself a committed rename.

### D2 — The rewrite goes through the project's own lexer, and splices source text

`src/services/templateIdRename.ts` tokenizes each expression with `tokenize()`
and replaces only tokens of type `identifier` whose `value` equals the old
name, by splicing the **original source string** at the mapped offset.

Three consequences are deliberate and non-negotiable:

- **No `String.replace`, no regular expression, on formula text anywhere.**
  Token identity is the only thing that distinguishes `READ_RES` from
  `READ_RESULT`.
- **The expression is never rebuilt from tokens.** Reconstruction would
  discard the author's spacing, line breaks and comments. Everything except
  the renamed identifiers comes back byte-identical.
- **Several names are renamed simultaneously, in one pass.** A section rename
  changes every column key in that section at once; applying them one after
  another could chain `A → B → C`, and deciding every occurrence against the
  original token makes that unrepresentable.

Because `Position` carries no absolute offset, the mapping back to an offset is
computed by counting line starts exactly the way the lexer counts them
(advancing past `\n` only). Where the mapped offset and the source ever
disagree, the whole rewrite is abandoned and reported rather than applied — a
mis-spliced formula that still parses is precisely the failure this ADR
exists to prevent.

### D3 — An expression that cannot be read is reported, never mangled, and never blocks the rename

A formula that does not tokenize (`%`, `//`, an unterminated string) comes back
byte-identical with a stated reason, shown in the preview so the author can
repair it by hand. A half-typed draft that tokenizes but does not yet parse
*is* rewritten: token boundaries, not parseability, are what make the splice
correct, and leaving a dead name in a draft the author is still writing helps
nobody.

### D4 — Saved records are never rewritten, because they pin a published version

Nothing in the rename path touches a `CalibrationRecord` or a published
`RecorderTemplateVersion`. A record's `RecordRow` keys are
`${sectionId}_${columnId}` belonging to the pinned version that produced them
(`types.ts:1061`); rewriting them would separate the numbers from the maths
that made them.

This is not a new protection. It is the existing one (ADR-005), and this ADR's
contribution is to keep the rename inside the mutable draft where that
protection already holds. `templateIdRename.ts` is typed against
`Pick<RecorderTemplate, 'sections' | 'summaryFields' | 'reportBlocks'>`, so it
cannot be handed a record or a version snapshot at all.

**ADR-005's revision behaviour is unchanged, and was reaffirmed by the owner on
2026-09-08:** a revision inherits the original's pinned template version. If
the reason to revise is that the formula was wrong, the correct action remains
a fresh calibration against a newly published version, not a revision.

### D5 — Certificate layouts are opt-in, per layout

A `RecordTableElement` holds an ordered `columns` list of
`${sectionId}_${columnId}` keys and an ordered `sections` list of section ids.
Renaming a key leaves a layout pointing at a key that no longer exists, and
`getRecordTableColumns` silently drops it — the column stops printing.

A `PdfTemplate` has no `equipmentTypeId`, so the affected layouts can only be
found by scanning all of them; and one layout may serve more than one equipment
type, so updating it for **this** template can break it for another. The
dialog therefore lists each affected layout with its own tick box, **unticked
by default**, and writes only what the author ticked. A layout that fails to
write is named; the rest of the rename stays applied.

Both places a layout keeps elements are scanned and rewritten:
`PdfTemplate.elements` and every `PdfPage.elements`. `undefined` and `[]` are
preserved as distinct on both `sections` and `columns` — conflating them was
the Phase 29 bug where deselecting the last section silently re-selected all of
them.

### D6 — A text block's `{...}` placeholders are a reference site, and are rewritten

`ReportBlock.text` interpolates `{expression}` placeholders through the same
formula language (ADR-017 D6), and `verifyReportBlocks` validates each one as
an expression in block context. A rename that skipped them would leave an
unknown-variable error behind at Verify — the exact failure this phase removes.

The placeholder *spans* are located the way `reportBlockText.ts:61` locates
them (no nesting, ending at the first `}`), scanned by hand rather than by
regular expression; only the source between the braces reaches the lexer, and
only that is spliced. Spacing inside the braces survives, because the inner
source is passed through untrimmed.

### D7 — Custom functions are out of scope

`CustomFunction.expression` is evaluated with params only — a column name
cannot appear in one, and a function body cannot reach `ENV_`, `STD_` or
`SUMMARY_` (`types.ts:590-596`, verified against `validateCustomFunctions`).
Nothing in a custom function is renamed.

## Consequences

- Renaming is now a reviewed action with a before/after preview, so the author
  sees the full blast radius before committing to it. That is a slower path
  than typing, and deliberately so.
- The rename is applied to the **draft, in memory**, exactly as any other edit
  is. Saving remains the author's existing Save action; there is no new
  template write path. The only immediate write is to a ticked layout, which
  lives in another collection and has no draft of its own — so cancelling the
  Save after a rename leaves the template alone but leaves the ticked layouts
  already updated. This asymmetry is stated in the dialog.
- A pre-Phase-39 test asserted that typing into an existing section's ID box
  changes the ID (`builderTabInventory.test.tsx:226`). That assertion encodes
  precisely the behaviour D1 removes, and the two cannot both hold. See
  `docs/PHASE_39_RESULT.md`.
- `TEMPLATE_ID_PATTERN` restates the rule in `recorderTemplateValidation.ts:34`,
  which that module does not export. The two are pinned together
  behaviourally by `templateIdRename.test.ts` rather than by a shared constant,
  because Phase 39 was not permitted to modify the validation module.

## Rejected alternatives

**Find-and-replace on the expression text.** Rejected outright: `READ_RES` is a
substring of `READ_RESULT`, and the corruption is silent.

**Rebuilding the expression from the token list.** Correct on identifiers, but
it discards spacing, line breaks and comments, so every rename would reformat
the author's formula. Rejected.

**Renaming keys inside saved records so old records keep working.** Rejected —
it is the opposite of what ADR-005 protects. A record's numbers belong to the
version that produced them.

**Updating every affected certificate layout automatically.** Rejected: a
layout may serve more than one equipment type, so a silent update is as likely
to break a certificate as to fix one (D5).

**Blocking the rename when some formula cannot be parsed.** Rejected: a
template can hold several half-typed drafts at once, and refusing the rename
would leave a dead name in every one of them (D3).
