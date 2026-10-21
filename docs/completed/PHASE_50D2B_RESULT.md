# Phase 50D2B — Result: print the frozen certificate sentences in a PDF

**Date:** 2026-10-14 · **Status:** built, all tests green, **uncommitted** (owner commits) · nothing deployed,
no Firestore data or template touched, dev server not started.

## Pre-work (CLAUDE.md RULE 3/4/8)

```
git branch            → * feature/trace-ui   (others: feature/analysis-module, feature/calculation-trace,
                        feature/ci-test-gate, feature/data-recorder, master,
                        recovery-before-20251128-113145, recovery/20251128-115142)
git worktree list     → C:/Users/seela/Desktop/LIMS-New  53d04b2 [feature/trace-ui]   (only one)
git status --short    → 246 entries (dirty on purpose, left as is)
node processes        →
  26564 / 19812  "C:\Program Files\nodejs\node.exe" ...\npm\bin\npx-cli.js -y @modelcontextprotocol/server-pdf --stdio
  13116 / 22820  node C:\Users\seela\AppData\Local\npm-cache\_npx\6583fba12287d067\...\@modelcontextprotocol\server-pdf\dist\index.js --stdio
  19484          "C:\Program Files\nodejs\node.exe" "C:\Program Files\nodejs/node_modules/npm/bin/npm-cli.js" run dev
  17032          node C:\Users\seela\Desktop\LIMS-New\node_modules\.bin\..\vite\bin\vite.js
```

Nothing runs from `LIMS-New-Backup`. The Vite dev server runs from `C:\Users\seela\Desktop\LIMS-New`
(the directory edited). Every edited file was copied to the session scratchpad before editing.

| | Test files | Tests | `tsc --noEmit` |
|---|---|---|---|
| Baseline (start) | 178 passed | 3266 passed | 0 errors |
| Final | **181 passed** | **3302 passed** (3266 + 36 new) | **0 errors** |

## Files touched

| File | Lines (now) | Why |
|---|---|---|
| `src/modules/pdf-template-builder/types.ts` | 104-111 | `TextElement.certificateText?: { blockId: string; directionId?: string }` with doc comment |
| `src/services/pdf-renderers/certificateTextSource.ts` | new, 56 lines | `certificateTextFor` — the one helper (Task 1) |
| `src/services/pdfTemplateRenderer.ts` | 44 (import); 901-905 | new first branch in `resolveTextElementContent`; the old `if (element.dataSource?.key)` became `else if`, otherwise untouched |
| `src/services/pdfDataResolver.ts` | 10 (import); 533-546 | `validateTemplate`: a missing certificate sentence adds a `MissingDataReport`, before the "skip elements without dataSource" line |
| `src/modules/pdf-template-builder/addPanelCatalog.ts` | 10-11 (header comment); 26-27 (union); 177-180 (category); 232-239 (switch case) | "Certificate Text" item after Record Table and its payload |
| `src/modules/pdf-template-builder/models/PdfElement.ts` | 323-326 | `getElementLabel`, case `'text'`: certificate-text label |
| `src/modules/pdf-template-builder/components/ElementPropertiesPanel.tsx` | 664-686; 745-796; 916 | text panel only: sentence list; "Certificate sentence" section; the "Content" section wrapped in `{!certificateText && ( … )}` (its body unchanged) |
| `docs/adr/ADR-017-report-blocks.md` | 125-130 | "Amended by Phase 50D2B" paragraph under D9; nothing else changed |
| 3 new test files | — | see below |
| `docs/PHASE_50D2B_RESULT.md` | new | this report |

All edited files are LF, as they were before.

### `src/services/pdf-renderers/certificateTextSource.ts` (full content)

```ts
/**
 * Phase 50D2B — the one place a certificate-text element's sentence is picked,
 * used by pdfTemplateRenderer.resolveTextElementContent and
 * pdfDataResolver.validateTemplate.
 *
 * The sentences were filled and frozen at commit (Phase 50D2): per direction in
 * `record.directions[id].reportText` when the PINNED template has directions,
 * else in `record.reportText`; keyed by text-block id. "Performed" has the
 * directionRule.ts meaning. The text is returned exactly as stored — an
 * `[unresolved: …]` marker passes through untouched.
 */

interface CertificateTextContext {
  record?: {
    reportText?: Record<string, string>;
    directions?: Record<string, { reportText?: Record<string, string> } | undefined>;
  } | null;
  recordTemplate?: { directions?: Array<{ id: string }> } | null;
}

export function certificateTextFor(
  source: { blockId: string; directionId?: string },
  context: unknown,
): { text: string; missing: boolean } {
  const { record, recordTemplate } = (context as CertificateTextContext | null | undefined) ?? {};
  // R1: a Job or Documents PDF has no record.
  if (!record) return { text: '', missing: false };
  // R2: no sentence chosen yet.
  if (!source.blockId) return { text: '', missing: true };

  const templateDirections = recordTemplate?.directions ?? [];
  if (templateDirections.length === 0) {
    // R4: directionId is ignored, as the Record Table ignores it.
    const text = record.reportText?.[source.blockId];
    return text === undefined ? { text: '', missing: true } : { text, missing: false };
  }

  // R3
  const directions = record.directions ?? {};
  const sentenceOf = (id: string): string | undefined => directions[id]?.reportText?.[source.blockId];

  if (source.directionId) {
    if (!Object.hasOwn(directions, source.directionId)) return { text: '', missing: false };
    const text = sentenceOf(source.directionId);
    return text === undefined ? { text: '', missing: true } : { text, missing: false };
  }

  const parts: string[] = [];
  for (const { id } of templateDirections) {
    if (!Object.hasOwn(directions, id)) continue;
    const text = sentenceOf(id);
    if (text === undefined) return { text: '', missing: true };
    if (text !== '') parts.push(text);
  }
  return { text: parts.join('; '), missing: false };
}
```

### Renderer branch (`pdfTemplateRenderer.ts:901-905`)

```ts
if (element.certificateText) {
  // Phase 50D2B: the sentence frozen on the record; missing = as a missing data source.
  const sentence = certificateTextFor(element.certificateText, jobData);
  text = sentence.missing ? (options.showMissingDataAsNA ? this.MISSING_DATA_LABEL : '') : sentence.text;
} else if (element.dataSource?.key) {   // ← existing branch, unchanged below
```

The text then goes through the existing `normalizePdfText`, font (Thai picked from the real text),
size, colour, bold/italic, alignment and line-height code. No colour or bold is added for `[unresolved: …]`.

### Missing-data entry (`pdfDataResolver.ts:533-546`)

`{ elementId, elementType: 'text', elementName: 'Certificate text', dataSource: 'certificateText.<blockId>' + ' (<directionId>)' when set,
section: 'record', reason: 'missing' }`. No block chosen → `certificateText.(no sentence chosen)`.
`MissingDataReport` has no field for "block" or "direction", so both go in `dataSource`, which the
Missing Data modal shows as "Data source: …". `section: 'record'` matches no builder section, so the
modal shows the group heading as the plain id "record" with the default 📋 icon.

## Tests added (all pass)

`src/services/pdf-renderers/__tests__/phase50d2bCertificateText.test.ts` — Task 1 gate, 14 tests, run and
green **before** Task 2 started:
- one direction (T) chosen, T performed → T's sentence exactly
- all directions, T and C performed → joined with "; " in template order (record lists C first)
- all directions, only T performed → "Tension: 2-50 kN"
- T chosen, T not performed → '' and NOT missing
- all directions, T performed but its reportText lacks the block → missing
- all directions, T performed with no reportText at all → missing
- T chosen, T performed but lacking the block → missing; an empty string is a sentence, not missing
- all directions: an empty sentence is skipped in the join, not missing
- all directions, no direction performed → '' and not missing
- (R4) reads record.reportText; directionId is ignored
- (R4) lacking the key (or reportText) → missing
- no record (a Job context) → '' and not missing
- empty blockId → missing
- a sentence containing "[unresolved: FIXED(1 / 0, 2)]" comes back unchanged

`src/services/pdf-renderers/__tests__/phase50d2bCertificateTextRender.test.ts` — Task 2c, 10 tests (fake jsPDF
and full `renderTemplateWithContext`, copied from `phase50d1DirectionPages.test.ts`):
- all directions on a T+C record → one line "Tension: 2-50 kN; Compression: 500-5,000 N"
- one direction chosen prints that direction's sentence, with its name from the sentence itself
- a T-only element on a C-only record draws nothing; the page's other text still prints
- the [unresolved: …] marker prints as typed, in the element's own (normal) style
- a missing sentence prints "-" with showMissingDataAsNA, nothing without it
- control: an ordinary static text element prints as before next to it
- validateTemplate: a performed direction without the sentence is listed, naming the block and the direction
- validateTemplate: a direction that was not performed is not listed; a present sentence is not listed
- validateTemplate: no sentence chosen yet is listed
- validateTemplate: a Job context (no record) lists nothing for a certificate-text element

`src/modules/pdf-template-builder/components/__tests__/phase50d2bCertificateTextControls.test.tsx` — Task 3d, 12 tests:
- Add panel: is listed in Calibration Record right after Record Table
- Add panel: builds a text element with certificateText { blockId: "" } and no data source or static text
- label: reads "Certificate text: (choose a sentence) · all directions" until chosen (canvas label and Layers name)
- label: names the block and the direction once chosen
- Properties: is shown instead of "Content"; the Sentence list offers the text block only (TXT, not table BUD)
- Properties: the Direction list is "All performed directions" plus each direction by label
- Properties: choosing TXT and then Tension stores { blockId: "TXT", directionId: "T" }
- Properties: a saved id not in the list stays selected as "<id> (not in this template)"
- Properties: with no recorder template chosen the amber note shows and no Direction list
- Properties: a recorder template with no text block also shows the amber note
- Properties: an ordinary text element still shows "Content" and no "Certificate sentence"
- Properties: a certificate-text element keeps Formatting and "Print this element"

## Proof no existing test was edited

Test files changed in this phase (every file under a `__tests__` folder newer than the start-of-phase status
snapshot): only the three new files above. Task 2d: every existing `pdfTemplateRenderer*.test.ts`,
`pdfDataResolver` test, `addPanelCatalog.test.ts` ("basic items" included), `AddElementPanel.test.tsx`,
`layerNames.test.ts` and `phase50d1*` test ran unedited in the full suite and passed (181/181 files).

## `git status` entries new since the start of this phase

```
 M docs/adr/ADR-017-report-blocks.md
 M src/modules/pdf-template-builder/models/PdfElement.ts
?? src/modules/pdf-template-builder/components/__tests__/phase50d2bCertificateTextControls.test.tsx
?? src/services/pdf-renderers/__tests__/phase50d2bCertificateText.test.ts
?? src/services/pdf-renderers/__tests__/phase50d2bCertificateTextRender.test.ts
?? src/services/pdf-renderers/certificateTextSource.ts
?? docs/PHASE_50D2B_RESULT.md
```

`types.ts`, `pdfTemplateRenderer.ts`, `pdfDataResolver.ts`, `ElementPropertiesPanel.tsx` were already ` M`, and
`addPanelCatalog.ts` was already `??`, before this phase — they changed again but add no new status line.

## What the owner sees (builder only, nothing saved)

1. Open any PDF template in the builder → **Add** tab → **Calibration Record** → "**Certificate Text**" is listed
   under "Record Table".
2. Click it: a box appears on the page reading **"🧾 Certificate text: (choose a sentence) · all directions"**
   (the Layers row shows the same without the 🧾).
3. Its properties show **"Certificate sentence"** instead of "Content", and — when no record table in this PDF
   template names a recorder template with a text block — the amber note *"No sentence to choose: …"*.
   Font, size, bold, colour, align, position and "Print this element" are there as for any text.
4. Leave without saving.

The printed sentence on a real record is seen in 50H.

## What in the prompt proved wrong or needed a decision

None of the stated facts was wrong in a way that changed the work: every file, line and type the prompt names
was checked and is where it says (small line shifts only: the "skip" lines are `:532-534`, not `:534-536`;
`ruleDirections` sits at `:406-428`). Points to note:

1. **Scope constraint vs. imports.** `pdfTemplateRenderer.ts` ("resolveTextElementContent only") and
   `pdfDataResolver.ts` ("validateTemplate only") each also needed one `import` line for `certificateTextFor`.
   That is the only change outside those functions.
2. **Canvas label has the emoji.** The canvas shows the full `getElementLabel` string, so it reads
   "🧾 Certificate text: (choose a sentence) · all directions". The text in "What the owner sees" in the prompt
   (no emoji) is what the Layers row shows.
3. **The sentence list could not reuse `ruleDirections`.** That memo yields directions, not recorder-template
   ids, and it sits outside the text panel. The text panel works out the same template ids again
   (same loop over pages and `template.elements`), with no new hook, so the change stays inside the text panel.
   Blocks are listed by `order`, once per id.
4. **A rule the prompt does not cover.** A context with a `record` but no `recordTemplate` is treated as a
   template without directions (R4: reads `record.reportText`). The print path always passes both.
5. **Direction dropdown, stale id.** As with the Sentence list, a saved `directionId` not in the list stays
   selected as "<id> (not in this template)" (the same 50D1 pattern). The prompt asked for this only on Sentence.
6. **Long sentences are clipped at the default height.** The new element is 300 × 20 pt at 10 pt, so like any
   text element with a height it prints only as many lines as fit (one line here). The two-direction range line
   fits; a longer statement (e.g. reversibility) needs a taller box. This is existing text-element behaviour,
   not changed here.
7. **Not checked by me:** that no Firestore recorder template has a text block yet (the prompt's reason the amber
   note will show). I did not read Firestore. The note shows whenever the list of text blocks is empty.

## Housekeeping

Phase 50D2's files are in `docs/completed/` (`PHASE_50D2_PROMPT_CERTIFICATE_TEXT.md`, `PHASE_50D2_RESULT.md`,
`PHASE_50D2_RESULT_STOPPED.md`, `PHASE_50D2_CORRECTION_TEXTS_FIELD.md`). The `docs/` root now holds only
`FORMULA_REFERENCE.md`, `PHASE_50_STATUS.md`, `PHASE_50D2B_PROMPT_CERTIFICATE_TEXT_ELEMENT.md` and
`PHASE_50D2B_RESULT.md` (plus the folders `adr/`, `completed/`, `reference/`, `validation-reports/`). Nothing moved.
